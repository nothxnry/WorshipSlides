function escXml(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface PptxSlideData {
  title: string;
  body: string;
  isTitle?: boolean;
  backgroundDataUrl?: string;
  backgroundColor?: string;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export async function parsePptxFile(file: File): Promise<PptxSlideData[]> {
  const buf = await file.arrayBuffer();
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);

  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) throw new Error('Invalid .pptx archive');

  const cdEntries = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);
  const dec = new TextDecoder('utf-8');

  type ZipEntry = { name: string; compMethod: number; compSize: number; localOffset: number };
  const entriesMap = new Map<string, ZipEntry>();
  const slideFiles: Array<{ num: number; entry: ZipEntry }> = [];

  for (let i = 0; i < cdEntries; i++) {
    if (view.getUint32(cdOffset, true) !== 0x02014b50) break;
    const compMethod = view.getUint16(cdOffset + 10, true);
    const compSize = view.getUint32(cdOffset + 20, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localOffset = view.getUint32(cdOffset + 42, true);

    const fileName = dec.decode(bytes.slice(cdOffset + 46, cdOffset + 46 + nameLen));
    const entry: ZipEntry = { name: fileName, compMethod, compSize, localOffset };
    entriesMap.set(fileName, entry);

    const match = fileName.match(/^ppt\/slides\/slide(\d+)\.xml$/);
    if (match) {
      slideFiles.push({ num: Number(match[1]), entry });
    }
    cdOffset += 46 + nameLen + extraLen + commentLen;
  }

  async function readEntryBytes(entry: ZipEntry): Promise<Uint8Array> {
    const localNameLen = view.getUint16(entry.localOffset + 26, true);
    const localExtraLen = view.getUint16(entry.localOffset + 28, true);
    const dataStart = entry.localOffset + 30 + localNameLen + localExtraLen;
    const rawChunk = bytes.slice(dataStart, dataStart + entry.compSize);

    if (entry.compMethod === 0) return rawChunk;
    if (entry.compMethod === 8) {
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(rawChunk);
      writer.close();
      const outBuf = await new Response(ds.readable).arrayBuffer();
      return new Uint8Array(outBuf);
    }
    return new Uint8Array();
  }

  slideFiles.sort((a, b) => a.num - b.num);
  const extracted: PptxSlideData[] = [];

  for (const sf of slideFiles) {
    const xmlText = dec.decode(await readEntryBytes(sf.entry));
    const doc = new DOMParser().parseFromString(xmlText, 'application/xml');

    // 1. Extract Text Paragraphs
    const paragraphs = Array.from(doc.getElementsByTagName('a:p'));
    const lines = paragraphs
      .map((p) =>
        Array.from(p.getElementsByTagName('a:t'))
          .map((t) => t.textContent || '')
          .join('')
          .trim()
      )
      .filter(Boolean);

    // 2. Extract Slide Background (Image rId or Solid Hex Color)
    let backgroundDataUrl = '';
    let backgroundColor = '';
    const bgNode = doc.getElementsByTagName('p:bg')[0];
    if (bgNode) {
      const blip = bgNode.getElementsByTagName('a:blip')[0];
      const embedId = blip?.getAttribute('r:embed');
      if (embedId) {
        const relsEntry = entriesMap.get(`ppt/slides/_rels/slide${sf.num}.xml.rels`);
        if (relsEntry) {
          const relsXml = dec.decode(await readEntryBytes(relsEntry));
          const relsDoc = new DOMParser().parseFromString(relsXml, 'application/xml');
          const rel = Array.from(relsDoc.getElementsByTagName('Relationship')).find(
            (r) => r.getAttribute('Id') === embedId
          );
          const target = rel?.getAttribute('Target');
          if (target) {
            const normalizedPath = target.startsWith('../')
              ? 'ppt/' + target.slice(3)
              : `ppt/slides/${target}`;
            const mediaEntry = entriesMap.get(normalizedPath);
            if (mediaEntry) {
              const mediaBytes = await readEntryBytes(mediaEntry);
              const ext = normalizedPath.split('.').pop()?.toLowerCase() || 'png';
              const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : `image/${ext}`;
              backgroundDataUrl = `data:${mime};base64,${uint8ToBase64(mediaBytes)}`;
            }
          }
        }
      } else {
        const srgb = bgNode.getElementsByTagName('a:srgbClr')[0];
        const hex = srgb?.getAttribute('val');
        if (hex) backgroundColor = `#${hex}`;
      }
    }

    if (lines.length > 0 || backgroundDataUrl) {
      extracted.push({
        title: lines[0] || '',
        body: lines.slice(1).join('\n'),
        backgroundDataUrl,
        backgroundColor,
      });
    }
  }

  return extracted;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function downloadAsPptx(filename: string, slides: PptxSlideData[]) {
  const enc = new TextEncoder();
  const safeSlides = slides.length > 0 ? slides : [{ title: filename, body: '' }];

  const nsBase = ['http://openxmlformats.org', 'officeDocument', '2006'].join('/');
  const nsPres = [nsBase, 'presentationml'].join('/');
  const nsDraw = [nsBase, 'drawingml'].join('/');
  const nsRels = [nsBase, 'relationships'].join('/');
  const nsPkgRels = ['http://openxmlformats.org', 'package', '2006', 'relationships'].join('/');
  const nsTypes = ['http://openxmlformats.org', 'package', '2006', 'content-types'].join('/');

  const relPres = `${nsRels}/officeDocument`;
  const relSlide = `${nsRels}/slide`;
  const relMaster = `${nsRels}/slideMaster`;
  const relLayout = `${nsRels}/slideLayout`;
  const relTheme = `${nsRels}/theme`;

  const files: Array<{ name: string; data: Uint8Array }> = [];

  const contentTypesSlides = safeSlides
    .map(
      (_, i) =>
        `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    )
    .join('');

  files.push({
    name: '[Content_Types].xml',
    data: enc.encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Types xmlns="${nsTypes}">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
        `<Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>` +
        `<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>` +
        `<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>` +
        `<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>` +
        contentTypesSlides +
        `</Types>`
    ),
  });

  files.push({
    name: '_rels/.rels',
    data: enc.encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="${nsPkgRels}">` +
        `<Relationship Id="rId1" Type="${relPres}" Target="ppt/presentation.xml"/>` +
        `</Relationships>`
    ),
  });

  const presRels = safeSlides
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 2}" Type="${relSlide}" Target="slides/slide${i + 1}.xml"/>`
    )
    .join('');

  files.push({
    name: 'ppt/_rels/presentation.xml.rels',
    data: enc.encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="${nsPkgRels}">` +
        `<Relationship Id="rId1" Type="${relMaster}" Target="slideMasters/slideMaster1.xml"/>` +
        presRels +
        `</Relationships>`
    ),
  });

  const sldIdLst = safeSlides
    .map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`)
    .join('');

  files.push({
    name: 'ppt/presentation.xml',
    data: enc.encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<p:presentation xmlns:a="${nsDraw}" xmlns:r="${nsRels}" xmlns:p="${nsPres}">` +
        `<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>` +
        `<p:sldIdLst>${sldIdLst}</p:sldIdLst>` +
        `<p:sldSz cx="12192000" cy="6858000"/>` +
        `<p:notesSz cx="6858000" cy="9144000"/>` +
        `</p:presentation>`
    ),
  });

  files.push({
    name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels',
    data: enc.encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="${nsPkgRels}">` +
        `<Relationship Id="rId1" Type="${relLayout}" Target="../slideLayouts/slideLayout1.xml"/>` +
        `<Relationship Id="rId2" Type="${relTheme}" Target="../theme/theme1.xml"/>` +
        `</Relationships>`
    ),
  });

  files.push({
    name: 'ppt/slideMasters/slideMaster1.xml',
    data: enc.encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<p:sldMaster xmlns:a="${nsDraw}" xmlns:r="${nsRels}" xmlns:p="${nsPres}">` +
        `<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>` +
        `<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>` +
        `<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>` +
        `</p:sldMaster>`
    ),
  });

  files.push({
    name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
    data: enc.encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="${nsPkgRels}">` +
        `<Relationship Id="rId1" Type="${relMaster}" Target="../slideMasters/slideMaster1.xml"/>` +
        `</Relationships>`
    ),
  });

  files.push({
    name: 'ppt/slideLayouts/slideLayout1.xml',
    data: enc.encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<p:sldLayout xmlns:a="${nsDraw}" xmlns:r="${nsRels}" xmlns:p="${nsPres}" type="blank">` +
        `<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>` +
        `</p:sldLayout>`
    ),
  });

  files.push({
    name: 'ppt/theme/theme1.xml',
    data: enc.encode(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<a:theme xmlns:a="${nsDraw}" name="WorshipSlides">` +
        `<a:themeElements>` +
        `<a:clrScheme name="Worship"><a:dk1><a:srgbClr val="020617"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="0F172A"/></a:dk2><a:lt2><a:srgbClr val="F8FAFC"/></a:lt2><a:accent1><a:srgbClr val="2563EB"/></a:accent1><a:accent2><a:srgbClr val="3B82F6"/></a:accent2><a:accent3><a:srgbClr val="60A5FA"/></a:accent3><a:accent4><a:srgbClr val="93C5FD"/></a:accent4><a:accent5><a:srgbClr val="1D4ED8"/></a:accent5><a:accent6><a:srgbClr val="1E40AF"/></a:accent6><a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="1D4ED8"/></a:folHlink></a:clrScheme>` +
        `<a:fontScheme name="Worship"><a:majorFont><a:latin typeface="Calibri"/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/></a:minorFont></a:fontScheme>` +
        `<a:fmtScheme name="Worship"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>` +
        `</a:themeElements>` +
        `</a:theme>`
    ),
  });

  safeSlides.forEach((s, idx) => {
    files.push({
      name: `ppt/slides/_rels/slide${idx + 1}.xml.rels`,
      data: enc.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Relationships xmlns="${nsPkgRels}">` +
          `<Relationship Id="rId1" Type="${relLayout}" Target="../slideLayouts/slideLayout1.xml"/>` +
          `</Relationships>`
      ),
    });

    const paragraphs: string[] = [];
    if (s.isTitle) {
      paragraphs.push(
        `<a:p><a:pPr algn="ctr"/><a:r><a:rPr lang="en-US" sz="4800" b="1"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:rPr><a:t>${escXml(s.title)}</a:t></a:r></a:p>`
      );
      if (s.body) {
        paragraphs.push(
          `<a:p><a:pPr algn="ctr"/><a:r><a:rPr lang="en-US" sz="2400"><a:solidFill><a:srgbClr val="94A3B8"/></a:solidFill></a:rPr><a:t>${escXml(s.body)}</a:t></a:r></a:p>`
        );
      }
    } else {
      if (s.title && s.body) {
        paragraphs.push(
          `<a:p><a:pPr algn="ctr"/><a:r><a:rPr lang="en-US" sz="3600" b="1"><a:solidFill><a:srgbClr val="60A5FA"/></a:solidFill></a:rPr><a:t>${escXml(s.title)}</a:t></a:r></a:p>`
        );
      }
      const lines = (s.body || s.title || '').split('\n');
      lines.forEach((line) => {
        paragraphs.push(
          `<a:p><a:pPr algn="ctr"/><a:r><a:rPr lang="en-US" sz="3400" b="1"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:rPr><a:t>${escXml(line)}</a:t></a:r></a:p>`
        );
      });
    }

    files.push({
      name: `ppt/slides/slide${idx + 1}.xml`,
      data: enc.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<p:sld xmlns:a="${nsDraw}" xmlns:r="${nsRels}" xmlns:p="${nsPres}">` +
          `<p:cSld>` +
          `<p:bg><p:bgPr><a:solidFill><a:srgbClr val="0F172A"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>` +
          `<p:spTree>` +
          `<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>` +
          `<p:sp>` +
          `<p:nvSpPr><p:cNvPr id="2" name="SlideText"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>` +
          `<p:spPr><a:xfrm><a:off x="762000" y="685800"/><a:ext cx="10668000" cy="5486400"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>` +
          `<p:txBody><a:bodyPr wrap="square" anchor="ctr"/><a:lstStyle/>${paragraphs.join('')}</p:txBody>` +
          `</p:sp>` +
          `</p:spTree>` +
          `</p:cSld>` +
          `</p:sld>`
      ),
    });
  });

  const localChunks: Uint8Array[] = [];
  const cdChunks: Uint8Array[] = [];
  let offset = 0;

  files.forEach((f) => {
    const nameBytes = enc.encode(f.name);
    const c = crc32(f.data);
    const size = f.data.length;

    const lh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(8, 0, true);
    lv.setUint32(14, c, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lh.set(nameBytes, 30);

    const ch = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(10, 0, true);
    cv.setUint32(16, c, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    ch.set(nameBytes, 46);

    localChunks.push(lh, f.data);
    cdChunks.push(ch);
    offset += lh.length + size;
  });

  const cdSize = cdChunks.reduce((acc, b) => acc + b.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);

  const blob = new Blob([...localChunks, ...cdChunks, eocd], {
    type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.pptx') ? filename : `${filename}.pptx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

          {/* 3. INDEPENDENT AUDIO DECK */}
          <div
            style={{
              padding: "0.65rem 0.8rem",
              borderRadius: "0.7rem",
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
              display: "flex",
              flexDirection: "column",
              gap: "0.45rem",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  fontSize: "0.68rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  color: "#38BDF8",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.3rem",
                }}
              >
                <Music size={12} /> Audio Deck
              </span>
              <label
                style={{
                  fontSize: "0.68rem",
                  color: "#94A3B8",
                  cursor: "pointer",
                  textDecoration: "underline",
                }}
              >
                Load Audio
                <input
                  type="file"
                  accept="audio/*"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = URL.createObjectURL(f);
                    setAudioSrc(url);
                    setAudioTrackName(f.name);
                    setTimeout(() => {
                      audioRef.current
                        ?.play()
                        .then(() => setIsAudioPlaying(true))
                        .catch(() => {});
                    }, 50);
                  }}
                />
              </label>
            </div>

            <div
              style={{
                fontSize: "0.75rem",
                color: audioTrackName ? "#F8FAFC" : "#64748B",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {audioTrackName || "No audio loaded (auto-plays slide audio)"}
            </div>

            {audioSrc && (
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <button
                  onClick={() => {
                    if (!audioRef.current) return;
                    if (isAudioPlaying) {
                      audioRef.current.pause();
                      setIsAudioPlaying(false);
                    } else {
                      audioRef.current.play().then(() => setIsAudioPlaying(true));
                    }
                  }}
                  style={{
                    padding: "0.3rem 0.55rem",
                    borderRadius: "0.4rem",
                    background: "#2563EB",
                    color: "#fff",
                    display: "flex",
                  }}
                >
                  {isAudioPlaying ? <Pause size={13} /> : <Play size={13} />}
                </button>

                <button
                  onClick={handleFadeOutAudio}
                  style={{
                    padding: "0.28rem 0.5rem",
                    borderRadius: "0.4rem",
                    background: "rgba(255,255,255,0.08)",
                    color: "#E2E8F0",
                    fontSize: "0.7rem",
                    fontWeight: 600,
                  }}
                >
                  Fade Out
                </button>

                <button
                  onClick={() => setAudioLoop((l) => !l)}
                  title="Loop Audio"
                  style={{
                    padding: "0.3rem",
                    borderRadius: "0.4rem",
                    background: audioLoop ? "rgba(56,189,248,0.2)" : "transparent",
                    color: audioLoop ? "#38BDF8" : "#64748B",
                  }}
                >
                  <Repeat size={13} />
                </button>

                <button
                  onClick={() => {
                    const nextMute = !isMuted;
                    setIsMuted(nextMute);
                    if (audioRef.current) audioRef.current.volume = nextMute ? 0 : audioVolume;
                  }}
                  style={{ padding: "0.3rem", color: "#94A3B8" }}
                >
                  {isMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                </button>
              </div>
            )}
          </div>

          {/* 4. QUICK LIVE BACKGROUND SWITCHER */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "0.35rem",
              }}
            >
              <span
                style={{
                  fontSize: "0.68rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  color: "#64748B",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.3rem",
                }}
              >
                <Layers size={12} /> Live Background Override
              </span>
              {liveBgOverride && (
                <button
                  onClick={() => setLiveBgOverride("")}
                  style={{ fontSize: "0.68rem", color: "#38BDF8" }}
                >
                  Reset
                </button>
              )}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, 1fr)",
                gap: "0.35rem",
              }}
            >
              {videoPresets.map((p: any) => {
                const selected = liveBgOverride === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setLiveBgOverride(selected ? "" : p.id)}
                    style={{
                      padding: "0.4rem 0.55rem",
                      borderRadius: "0.5rem",
                      fontSize: "0.72rem",
                      fontWeight: 500,
                      textAlign: "left",
                      background: selected
                        ? "rgba(37,99,235,0.28)"
                        : "rgba(255,255,255,0.04)",
                      border: selected
                        ? "1px solid #3B82F6"
                        : "1px solid rgba(255,255,255,0.08)",
                      color: "#E2E8F0",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.35rem",
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                      textOverflow: "ellipsis",
                    }}
                  >
                    <Film size={11} color="#60A5FA" style={{ flexShrink: 0 }} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                      {p.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://ftmihqfryssmqcvduojt.supabase.co/";
const supabaseAnonKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ0bWlocWZyeXNzbXFjdmR1b2p0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5MzU4ODIsImV4cCI6MjExMzUxMTg4Mn0.U78k42fSqdurYxHaa296p-bLiW_agqwnBSmhqD-0T5E";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

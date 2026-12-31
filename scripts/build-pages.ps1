# Static, indexable pages built from the site's data (run after any change to encyclopedia-data.js,
# encyclopedia-links.js or data/*.json, then commit the result):
#   powershell -ExecutionPolicy Bypass -File scripts\build-pages.ps1
# Writes
#   encyclopedia/<slug>                 one page per encyclopedia entry (description gold-linked at build time)
#   encyclopedia/browse/<letter>[-n]    A-Z index, 100 entries a page
#   encyclopedia/conflicts/<century>    Conflicts & Resolutions by century
#   encyclopedia/index-data.js          slim index for the search on /encyclopedia/ (and random entry)
#   state/<id>                          one page per state of the register without a profile; state/.htaccess sends
#                                       the ids that have a profile to /empire/<slug>
#   state/browse/<region>               states by region
#   today-in-history/<month>-<day>      one page per day of the year
#   countries/<country>, countries/     country histories (present-day countries with 3+ states), with maps
#   centuries/<century>, centuries/     history by century (great powers, events, people, states, map)
#   encyclopedia/glossary               the term entries A-Z
#   paths/<slug>, paths/                reading paths (from reading-paths.js)
#   maps/atlas-data.js, maps/basemap.js, maps/world.svg   the atlas's states and outlines (data/geo.json, data/land.json:
#                                       scripts/fetch-geo.ps1 and scripts/make-basemap.ps1); ?v= stamped into /atlas
#   the generated blocks of encyclopedia/index, state/index, today-in-history/index, research (hub) and index (home),
#   enc-page.js's IDX_V, and the .htaccess files of state/, countries/, centuries/ and paths/
#   sitemap.xml (index) + sitemaps/*.xml, with lastmod kept in scripts/sitemap-state.tsv
#   images/encyclopedia/thumbs, images/states/thumbs   112 px copies for small pictures (scripts/make-thumbs.ps1, run first)
# Only files whose content changed are written; generated pages without a source any more are deleted.
# -SkipEntries keeps the existing entry pages (no linking, ~9 minutes faster) - for testing the other page sets.
param([string]$Repo = (Split-Path $PSScriptRoot), [string]$Reviewed = 'October 2026', [switch]$SkipEntries)
$ErrorActionPreference = 'Stop'
$SITE = 'https://the-epoch-institute.org'; $TODAY = (Get-Date).ToString('yyyy-MM-dd'); $YEAR = (Get-Date).Year
$clock = [Diagnostics.Stopwatch]::StartNew()
function Say([string]$m) { Write-Host ('[{0,4}s] {1}' -f [int]$clock.Elapsed.TotalSeconds, $m) }
. "$PSScriptRoot\lib\enc-fn.ps1"   # EncRx, EncPick, EncOk, EncYears (same rules as ENC_FN in the browser)
. "$PSScriptRoot\lib\clue-check.ps1"   # ClueOwnFault, ClueSet, ClueNamed: no game clue gives an answer away
# the 112 px copies of the encyclopedia and state pictures for small places (only new or changed pictures are redone)
foreach ($thLine in (& "$PSScriptRoot\make-thumbs.ps1" -Repo $Repo)) { Say "thumbs: $thLine" }

if (-not ('EpochBuild.W' -as [type])) {
  Add-Type -Language CSharp -TypeDefinition @'
using System; using System.Collections.Generic; using System.IO; using System.Text; using System.Text.RegularExpressions; using System.Security.Cryptography;
namespace EpochBuild {
public static class W {
  static readonly UTF8Encoding U8 = new UTF8Encoding(false);
  public static string H(string s) {
    if (string.IsNullOrEmpty(s)) return "";
    var sb = new StringBuilder(s.Length + 16);
    foreach (char c in s) { switch (c) { case '&': sb.Append("&amp;"); break; case '<': sb.Append("&lt;"); break; case '>': sb.Append("&gt;"); break; case '"': sb.Append("&quot;"); break; default: sb.Append(c); break; } }
    return sb.ToString();
  }
  // JSON string literal; '<' escaped so no "</script>" can end a JSON-LD block
  public static string J(string s) {
    if (s == null) return "null";
    var sb = new StringBuilder(s.Length + 8); sb.Append('"');
    foreach (char c in s) {
      switch (c) {
        case '"': sb.Append("\\\""); break; case '\\': sb.Append("\\\\"); break; case '\n': sb.Append("\\n"); break;
        case '\r': sb.Append("\\r"); break; case '\t': sb.Append("\\t"); break; case '<': sb.Append("\\u003c"); break;
        default: if (c < 0x20) sb.AppendFormat("\\u{0:x4}", (int)c); else sb.Append(c); break;
      }
    }
    return sb.Append('"').ToString();
  }
  // encyclopedia page's fold(): NFD, drop U+0300-036F, lower case
  public static string Fold(string s) {
    if (s == null) return "";
    string d = s.Normalize(NormalizationForm.FormD); var sb = new StringBuilder(d.Length);
    foreach (char c in d) if (c < '̀' || c > 'ͯ') sb.Append(c);
    return sb.ToString().ToLowerInvariant();
  }
  // shared-data.js toSlug(): profile URLs
  public static string ToSlug(string n) { return Regex.Replace(Fold(n).Replace("'", "").Replace("’", ""), "[^a-z0-9]+", "-").Trim('-'); }
  static readonly Regex Lead = new Regex("^(al-|el-|the )"), NonAn = new Regex("^[^a-z0-9]+");
  public static string SortKey(string name) { return NonAn.Replace(Lead.Replace(Fold(name), "", 1), "", 1); }
  // stable order by ordinal string comparison (as JavaScript's sort of strings)
  public static int[] Order(string[] keys) {
    var idx = new int[keys.Length]; for (int i = 0; i < idx.Length; i++) idx[i] = i;
    Array.Sort(idx, (a, b) => { int c = string.CompareOrdinal(keys[a], keys[b]); return c != 0 ? c : a.CompareTo(b); });
    return idx;
  }
  // one line of encyclopedia-data.js -> JSON (quote the keys outside strings)
  public static string QuoteKeys(string s) {
    var sb = new StringBuilder(s.Length + 64); bool str = false;
    for (int i = 0; i < s.Length; i++) {
      char c = s[i];
      if (str) { sb.Append(c); if (c == '\\' && i + 1 < s.Length) { sb.Append(s[++i]); continue; } if (c == '"') str = false; continue; }
      if (c == '"') { str = true; sb.Append(c); continue; }
      if (c == '{' || c == ',') {
        sb.Append(c); int j = i + 1;
        while (j < s.Length && (char.IsLetterOrDigit(s[j]) || s[j] == '_')) j++;
        if (j > i + 1 && j < s.Length && s[j] == ':') { sb.Append('"').Append(s, i + 1, j - i - 1).Append('"'); i = j - 1; }
        continue;
      }
      sb.Append(c);
    }
    return sb.ToString();
  }
  public static bool WriteIfChanged(string path, string content) {
    byte[] b = U8.GetBytes(content);
    if (File.Exists(path)) { byte[] o = File.ReadAllBytes(path); if (o.Length == b.Length) { bool same = true; for (int i = 0; i < b.Length; i++) if (o[i] != b[i]) { same = false; break; } if (same) return false; } }
    string dir = Path.GetDirectoryName(path); if (!Directory.Exists(dir)) Directory.CreateDirectory(dir);
    for (int attempt = 1; ; attempt++) {   // a virus scanner or indexer may hold a file it just saw being written
      try { File.WriteAllBytes(path, b); return true; }
      catch (Exception ex) { if (attempt >= 8 || !(ex is IOException || ex is UnauthorizedAccessException)) throw; System.Threading.Thread.Sleep(250 * attempt); }
    }
  }
  public static int[] JpegSize(string path) {
    try {
      using (var f = File.OpenRead(path)) {
        int a = f.ReadByte(), b = f.ReadByte(); if (a != 0xFF || b != 0xD8) return null;
        while (f.Position < f.Length) {
          int m = f.ReadByte(); if (m != 0xFF) continue;
          do { m = f.ReadByte(); } while (m == 0xFF);
          if (m < 0 || m == 0xD9) return null;
          if (m == 0x01 || (m >= 0xD0 && m <= 0xD8)) continue;
          int len = (f.ReadByte() << 8) | f.ReadByte();
          if ((m >= 0xC0 && m <= 0xC3) || (m >= 0xC5 && m <= 0xC7) || (m >= 0xC9 && m <= 0xCB) || (m >= 0xCD && m <= 0xCF)) {
            f.ReadByte(); int h = (f.ReadByte() << 8) | f.ReadByte(); int w = (f.ReadByte() << 8) | f.ReadByte(); return new[] { w, h };
          }
          f.Seek(len - 2, SeekOrigin.Current);
        }
      }
    } catch { }
    return null;
  }
  public static string Sha1(string s) {
    using (var h = SHA1.Create()) { var sb = new StringBuilder(); foreach (byte x in h.ComputeHash(U8.GetBytes(s))) sb.Append(x.ToString("x2")); return sb.ToString(); }
  }
  // sentences: a full stop ends one unless it closes an abbreviation ("c.", "St.", "v."), an initial ("W. E. B. Du
  // Bois", "H. V. Evatt") or a dotted abbreviation ("U.S."); a regnal numeral ("Charles V. He ...") and "D.C." end one.
  // The same rules as make-previews.ps1 and the Kids-mode "In short" (shared-nav.js firstSentence).
  static readonly Regex SentCand = new Regex("[.!?][\"'”’)\\]]*\\s+(?=[\"'“‘(]?[A-Z0-9])");
  static readonly Regex Abbr = new Regex("^(c|ca|fl|r|b|d|St|Mt|Ft|Mr|Mrs|Ms|Dr|Jr|Sr|vs|v|vz|No|Nos|vol|ed|eds|tr|Co|Bros|Gen|Col|Capt|Lt|Sgt|Rev|Fr|Sen|Gov|Hon|Prof)$");
  static readonly Regex Dotted = new Regex("^([A-Za-z]\\.)+[A-Za-z]$"), Initial = new Regex("^[A-Z]\\.");
  public static List<string> Sentences(string text) {
    var res = new List<string>(); int start = 0;
    foreach (Match m in SentCand.Matches(text)) {
      if (text[m.Index] == '.') {
        var ws = text.Substring(start, m.Index - start).Split((char[])null, StringSplitOptions.RemoveEmptyEntries);
        string w = ws.Length > 0 ? ws[ws.Length - 1].TrimStart('(', '"', '\'', '“', '‘') : "";
        int dash = w.LastIndexOfAny(new[] { '–', '—', '-' }); if (dash >= 0) w = w.Substring(dash + 1);
        if (Abbr.IsMatch(w) || (Dotted.IsMatch(w) && w != "D.C")) continue;
        if (w.Length == 1 && w[0] >= 'A' && w[0] <= 'Z' && !("IVX".IndexOf(w[0]) >= 0 && !(ws.Length > 1 && Initial.IsMatch(ws[ws.Length - 2])) && !Initial.IsMatch(text.Substring(m.Index + m.Length)))) continue;
      }
      int end = m.Index + m.Value.TrimEnd().Length;
      res.Add(text.Substring(start, end - start).Trim()); start = m.Index + m.Length;
    }
    if (start < text.Length && text.Substring(start).Trim().Length > 0) res.Add(text.Substring(start).Trim());
    return res;
  }
  // meta description: whole sentences up to max characters, else cut at a word
  public static string Summary(string text, int max) {
    if (string.IsNullOrEmpty(text)) return "";
    text = Regex.Replace(text.Trim(), "\\s+", " "); if (text.Length <= max) return text;
    var sb = new StringBuilder();
    foreach (var p in Sentences(text)) { if (sb.Length + (sb.Length > 0 ? 1 : 0) + p.Length > max) break; if (sb.Length > 0) sb.Append(' '); sb.Append(p); }
    if (sb.Length >= 70) return sb.ToString();
    int cut = text.LastIndexOf(' ', max - 2); if (cut < 40) cut = max - 2;
    return text.Substring(0, cut).TrimEnd(',', ';', ':', ' ', '(') + "…";
  }
  public static string FirstSentence(string text, int max) {
    if (string.IsNullOrEmpty(text)) return "";
    var parts = Sentences(text.Trim()); string s = parts.Count > 0 ? parts[0] : text.Trim();
    if (s.Length <= max) return s;
    int cut = s.LastIndexOf(' ', max - 2); if (cut < 30) cut = max - 2;
    return s.Substring(0, cut).TrimEnd(',', ';', ':', ' ', '(') + "…";
  }
  static readonly Regex Wd = new Regex("\\p{L}{3,}");
  public static string[] Words(string text) {
    var set = new HashSet<string>(); foreach (Match m in Wd.Matches(text)) set.Add(m.Value.ToLowerInvariant());
    var a = new string[set.Count]; set.CopyTo(a); return a;
  }
  public static string LongestWord(string text) {
    string best = null; foreach (Match m in Wd.Matches(text)) if (best == null || m.Value.Length > best.Length) best = m.Value;
    return best == null ? null : best.ToLowerInvariant();
  }
  // forms under which a name's keyword can appear in a text word: plural -s/-es, term -y/-ies
  public static string[] Variants(string w) {
    var v = new List<string> { w };
    if (w.EndsWith("ies") && w.Length > 4) v.Add(w.Substring(0, w.Length - 3));
    if (w.EndsWith("es") && w.Length > 4) v.Add(w.Substring(0, w.Length - 2));
    if ((w.EndsWith("s") || w.EndsWith("y")) && w.Length > 3) v.Add(w.Substring(0, w.Length - 1));
    return v.ToArray();
  }
  // encyclopedia page's yearOf(): first number of the dates, BCE negative; int.MinValue = none
  static readonly Regex Num = new Regex("(\\d{1,4})"), Bce = new Regex("BCE|BC\\b"), Ce = new Regex("CE\\b");
  // the day of a full date is not a year: "13 July 1260", "2–3 May 1815", "July 4, 1776" are read as 1260, 1815, 1776
  static readonly Regex DayMonth = new Regex("\\b\\d{1,2}(?:\\s*[–-]\\s*\\d{1,2})?\\s+(?=(?:January|February|March|April|May|June|July|August|September|October|November|December)\\b)|(?<=\\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\\s+)\\d{1,2}(?:\\s*[–-]\\s*\\d{1,2})?,");
  public static string Clean(string s) { return string.IsNullOrEmpty(s) ? (s ?? "") : DayMonth.Replace(s, ""); }
  public static int YearOf(string s) {
    s = Clean(s); var m = Num.Match(s); if (!m.Success) return int.MinValue;
    int y = int.Parse(m.Groups[1].Value);
    if (Bce.IsMatch(s)) { int end = s.IndexOf(m.Groups[1].Value, StringComparison.Ordinal) + m.Groups[1].Value.Length + 6; string head = s.Substring(0, Math.Min(end, s.Length)).Replace("BCE", ""); if (!Ce.IsMatch(head)) y = -y; }
    return y;
  }
  // first and last year written in a date ("c. 1390–1441", "27 BCE – 14 CE", "5th–4th century BCE"); null = none
  static readonly Regex CentW = new Regex("(\\d+)(?:st|nd|rd|th)(?:\\s*[–-]\\s*(\\d+)(?:st|nd|rd|th))?\\s+centur(?:y|ies)", RegexOptions.IgnoreCase), NumEra = new Regex("(\\d{1,4})(?:\\s*(BCE|BC|CE|AD)\\b)?");
  static readonly Regex YearW = new Regex("(?<!\\d)(\\d{1,4})(?!\\d|st\\b|nd\\b|rd\\b|th\\b)(?:\\s*(BCE|BC|CE|AD)\\b)?"), EraW = new Regex("\\b(BCE|BC|CE|AD)\\b");
  public static int[] Span(string s) {
    s = Clean(s); if (string.IsNullOrEmpty(s) || !Regex.IsMatch(s, "\\d")) return null;
    bool bce = Regex.IsMatch(s, "\\b(BCE|BC)\\b"); var c = CentW.Match(s);
    if (c.Success) {
      int a = int.Parse(c.Groups[1].Value), b = c.Groups[2].Success ? int.Parse(c.Groups[2].Value) : a;
      var r = bce ? new[] { -a * 100 + 1, -(b - 1) * 100 } : new[] { (a - 1) * 100, b * 100 - 1 };
      // a year written beside the century counts too ("c. 985–15th century", "13th century–1707", "9th century–221 BCE");
      // a bare year takes the era written after it, else CE ("1st century BCE–668")
      foreach (Match y in YearW.Matches(s)) {
        if (y.Index >= c.Index && y.Index < c.Index + c.Length) continue;
        string era = y.Groups[2].Value; if (era == "") { var e = EraW.Match(s, y.Index + y.Length); if (e.Success) era = e.Groups[1].Value; }
        int v = int.Parse(y.Groups[1].Value); if (era.StartsWith("BC")) v = -v;
        if (v < r[0]) r[0] = v; if (v > r[1]) r[1] = v;
      }
      return r;
    }
    var ms = NumEra.Matches(s); int n = ms.Count; if (n == 0) return null;
    var ys = new int[n];
    for (int i = 0; i < n; i++) { string era = ms[i].Groups[2].Value; for (int j = i + 1; era == "" && j < n; j++) era = ms[j].Groups[2].Value; int v = int.Parse(ms[i].Groups[1].Value); ys[i] = era.StartsWith("BC") ? -v : v; }
    // "1895–96": a shortened second year takes the first one's century
    for (int i = 1; i < n; i++) {
      string p0 = ms[i - 1].Groups[1].Value, p1 = ms[i].Groups[1].Value, gap = s.Substring(ms[i - 1].Index + ms[i - 1].Length, ms[i].Index - ms[i - 1].Index - ms[i - 1].Length).Trim();
      if (ys[i - 1] > 0 && ys[i] > 0 && p0.Length >= 3 && p1.Length <= 2 && p1.Length < p0.Length && (gap == "–" || gap == "-")) { int m = p1.Length == 1 ? 10 : 100, v = ys[i - 1] / m * m + ys[i]; ys[i] = v < ys[i - 1] ? v + m : v; }
    }
    int lo = ys[0], hi = ys[0]; foreach (int y in ys) { if (y < lo) lo = y; if (y > hi) hi = y; }
    return new[] { lo, hi };
  }
  // year pages: only firm years count - a bare year with an optional era ("1453", "480 BCE", "29 May 1453"), never
  // "c. 1450", "1450s", "1066 or 1067" or a century; int.MinValue = none
  const string Months = "January|February|March|April|May|June|July|August|September|October|November|December";
  static readonly Regex FirmRx = new Regex("^(?:(?:" + Months + ")\\s+)?(\\d{1,4})(?:\\s*(BCE|BC|CE|AD))?$"), EraEnd = new Regex("\\b(BCE|BC|CE|AD)\\s*$"), Dash = new Regex("\\s*[–-]\\s*");
  public static int Firm(string s, bool bceDefault) {
    s = Clean(s ?? "").Trim(); var m = FirmRx.Match(s); if (!m.Success) return int.MinValue;
    int v = int.Parse(m.Groups[1].Value); if (v == 0) return int.MinValue;
    bool bce = m.Groups[2].Success ? m.Groups[2].Value.StartsWith("BC") : bceDefault;
    return bce ? -v : v;
  }
  // dates made only of years, eras, months, "c." and "?" ("c. 1412–1431", "29 May 1453"); words make them something
  // else: "caliph 656–661 CE" is a reign, "unified Jurchens 1583–1616" a span of work, "traditionally 543–505 BCE" a
  // tradition, "1450s" a decade
  static readonly Regex DateWords = new Regex("(?:" + Months + ")|\\bc\\.|\\b(?:BCE|BC|CE|AD)\\b");
  public static bool PlainDates(string s) { return !Regex.IsMatch(DateWords.Replace(s ?? "", ""), "\\p{L}"); }
  // two firm years of a range ("1337–1453", "356–323 BCE", "63 BCE – 14 CE", "1412–" (second: none)); a part that is
  // not firm ("c. 1412") gives int.MinValue; null when the dates are not a plain range of two parts
  public static int[] Range(string d) {
    if (string.IsNullOrEmpty(d)) return null;
    string s = Clean(d).Trim(); if (!PlainDates(s)) return null;
    var parts = Dash.Split(s); if (parts.Length != 2) return null;
    var e1 = EraEnd.Match(parts[0]); var e2 = EraEnd.Match(parts[1]);
    bool bce1 = e1.Success ? e1.Groups[1].Value.StartsWith("BC") : (e2.Success && e2.Groups[1].Value.StartsWith("BC"));
    return new[] { Firm(parts[0], bce1), parts[1].Length > 0 ? Firm(parts[1], false) : int.MinValue };
  }
  // a person's firm birth and death years: "1412–1431", "c. 1412–1431" (the death only), "d. 1066", "b. 1950",
  // "356–323 BCE"; a reign ("r.", "reigned"), "fl." or a century gives none
  public static int[] Life(string d) {
    var r = new[] { int.MinValue, int.MinValue }; if (string.IsNullOrEmpty(d)) return r;
    string s = Clean(d).Trim();
    if (Regex.IsMatch(s, "^(r\\.|fl\\.|reigned|ruled)") || s.Contains("centur")) return r;
    if (s.StartsWith("d. ")) { r[1] = Firm(s.Substring(3), false); return r; }
    if (s.StartsWith("b. ")) { r[0] = Firm(s.Substring(3), false); return r; }
    var rg = Range(s); return rg ?? r;
  }
  // month and day written in the dates ("29 May 1453", "July 4, 1776") as month * 100 + day; 0 = none
  static readonly Regex MD1 = new Regex("\\b(\\d{1,2})\\s+(" + Months + ")\\b"), MD2 = new Regex("\\b(" + Months + ")\\s+(\\d{1,2}),");
  public static int MonthDay(string d) {
    if (string.IsNullOrEmpty(d)) return 0;
    var m = MD1.Match(d); if (m.Success) return (Array.IndexOf(Months.Split('|'), m.Groups[2].Value) + 1) * 100 + int.Parse(m.Groups[1].Value);
    m = MD2.Match(d); if (m.Success) return (Array.IndexOf(Months.Split('|'), m.Groups[1].Value) + 1) * 100 + int.Parse(m.Groups[2].Value);
    return 0;
  }
  public static string YearSlug(int y) { return y < 0 ? (-y) + "-bce" : y.ToString(); }
  // the dates as HTML, each firm year that has a page linked to /years/<y> (a day of the month, "c." years, decades,
  // centuries and "or" / "/" alternatives stay text)
  static readonly Regex NumTok = new Regex("(\\d{1,4})(\\s*(?:BCE|BC|CE|AD)\\b)?");
  public static string LinkYears(string d, HashSet<int> pages) {
    if (string.IsNullOrEmpty(d)) return "";
    if (Regex.IsMatch(d, "(?i)\\btrad(?:itionally|\\.)")) return H(d);   // a traditional date is not a year to go to
    var skip = new bool[d.Length]; foreach (Match dm in DayMonth.Matches(d)) for (int k = dm.Index; k < dm.Index + dm.Length; k++) skip[k] = true;
    var ms = NumTok.Matches(d); var sb = new StringBuilder(); int pos = 0;
    for (int i = 0; i < ms.Count; i++) {
      var m = ms[i]; if (skip[m.Index]) continue;
      int end = m.Index + m.Length; string before = d.Substring(0, m.Index), after = d.Substring(end);
      if (Regex.IsMatch(after, "^(s\\b|st\\b|nd\\b|rd\\b|th\\b|\\s*(or|/)\\s*\\d)") || Regex.IsMatch(before, "(\\bc\\.|\\bcirca|\\bafter|\\bbefore|\\d\\s*(or|/))\\s*$") || (m.Index > 0 && char.IsLetterOrDigit(d[m.Index - 1]))) continue;
      string era = m.Groups[2].Success ? m.Groups[2].Value.Trim() : "";
      for (int j = i + 1; era == "" && j < ms.Count; j++) if (ms[j].Groups[2].Success) era = ms[j].Groups[2].Value.Trim();
      int v = int.Parse(m.Groups[1].Value); int y = era.StartsWith("BC") ? -v : v;
      if (v == 0 || !pages.Contains(y)) continue;
      sb.Append(H(d.Substring(pos, m.Index - pos))).Append("<a href=\"/years/").Append(YearSlug(y)).Append("\">").Append(H(m.Value)).Append("</a>"); pos = end;
    }
    return sb.Append(H(d.Substring(pos))).ToString();
  }
  // the states alive in year yr (start <= yr <= end; NaN end: still exists): the map dots of the placed ones, written as
  // DotPath writes them (map-dot-s, then map-dot-p for the profiles), the number of dots, and the number of all alive
  public static object[] YearDots(double[] s, double[] e, double[] x, double[] y, bool[] placed, bool[] prof, double yr) {
    var a = new StringBuilder(); var b = new StringBuilder(); int nAll = 0, nDots = 0;
    for (int i = 0; i < s.Length; i++) {
      if (double.IsNaN(s[i]) || s[i] > yr || (!double.IsNaN(e[i]) && e[i] < yr)) continue;
      nAll++; if (!placed[i]) continue; nDots++;
      var t = prof[i] ? b : a; t.Append('M').Append(((long)Math.Round(x[i] * 10)).ToString()).Append(' ').Append(((long)Math.Round(y[i] * 10)).ToString()).Append("h0");
    }
    string html = (a.Length > 0 ? "<path class=\"map-dot-s\" d=\"" + a + "\"/>" : "") + (b.Length > 0 ? "<path class=\"map-dot-p\" d=\"" + b + "\"/>" : "");
    return new object[] { html, nDots, nAll };
  }
  // "see also" scores, as the encyclopedia page computed them: for every profile both entries are mentioned in,
  // 3 points per shared section + 1, + 0.5 if the other entry has a picture; ties keep discovery order
  public static int[][] SeeAlso(int[][] emp, int[][] mask, bool[] img, int nEmp, int take) {
    int n = emp.Length; var lists = new List<int>[nEmp]; for (int k = 0; k < nEmp; k++) lists[k] = new List<int>();
    for (int i = 0; i < n; i++) foreach (int k in emp[i]) lists[k].Add(i);
    var res = new int[n][];
    for (int i = 0; i < n; i++) {
      var score = new Dictionary<int, double>(); var order = new List<int>();
      for (int a = 0; a < emp[i].Length; a++) {
        int k = emp[i][a]; int mi = mask[i][a];
        foreach (int o in lists[k]) {
          if (o == i) continue;
          int om = 0; for (int b = 0; b < emp[o].Length; b++) if (emp[o][b] == k) { om = mask[o][b]; break; }
          int shared = Bits(mi & om);
          double add = shared * 3 + 1 + (img[o] ? 0.5 : 0);
          double cur; if (score.TryGetValue(o, out cur)) score[o] = cur + add; else { score[o] = add; order.Add(o); }
        }
      }
      res[i] = Top(score, order, take);
    }
    return res;
  }
  // fallback "see also" for entries no profile mentions: entries linked from the same state histories
  public static int[][] CoMentioned(int[][] groups, bool[] img, int nGroups, int take) {
    int n = groups.Length; var lists = new List<int>[nGroups]; for (int k = 0; k < nGroups; k++) lists[k] = new List<int>();
    for (int i = 0; i < n; i++) foreach (int k in groups[i]) lists[k].Add(i);
    var res = new int[n][];
    for (int i = 0; i < n; i++) {
      var score = new Dictionary<int, double>(); var order = new List<int>();
      foreach (int k in groups[i]) {
        if (lists[k].Count > 400) continue;   // a state history that links hundreds of entries says little about any pair
        foreach (int o in lists[k]) { if (o == i) continue; double add = 1 + (img[o] ? 0.25 : 0); double cur; if (score.TryGetValue(o, out cur)) score[o] = cur + add; else { score[o] = add; order.Add(o); } }
      }
      res[i] = Top(score, order, take);
    }
    return res;
  }
  static int[] Top(Dictionary<int, double> score, List<int> order, int take) {
    var pos = new Dictionary<int, int>(); for (int p = 0; p < order.Count; p++) pos[order[p]] = p;
    var arr = order.ToArray();
    Array.Sort(arr, (a, b) => { int c = score[b].CompareTo(score[a]); return c != 0 ? c : pos[a].CompareTo(pos[b]); });
    if (arr.Length > take) Array.Resize(ref arr, take);
    return arr;
  }
  static int Bits(int v) { int c = 0; while (v != 0) { c += v & 1; v >>= 1; } return c; }
}
}
'@
}
function Hx([string]$s) { [EpochBuild.W]::H($s) }
function Js([string]$s) { [EpochBuild.W]::J($s) }
Add-Type -AssemblyName System.Web.Extensions
$JSS = New-Object System.Web.Script.Serialization.JavaScriptSerializer; $JSS.MaxJsonLength = [int]::MaxValue; $JSS.RecursionLimit = 256
$U8 = New-Object Text.UTF8Encoding($false)
function ReadJson([string]$path) { $JSS.DeserializeObject([IO.File]::ReadAllText($path, $U8)) }

# ── labels (as on the encyclopedia and state pages) ─────────────────────────────────────────────────────────────────
$SING = @{ person = 'Person'; conflict = 'Conflict / resolution'; event = 'Event'; place = 'Place'; polity = 'State'; group = 'People / group'; institution = 'Institution'; term = 'Term'; idea = 'Religion / idea'; work = 'Work / monument'; factor = 'Historical factor' }
$TYPES = @(@('person', 'People'), @('conflict', 'Conflicts & Resolutions'), @('event', 'Events'), @('place', 'Places'), @('polity', 'States & dynasties'), @('group', 'Peoples & groups'), @('institution', 'Institutions & offices'), @('term', 'Terms'), @('idea', 'Religions & ideas'), @('work', 'Works & monuments'), @('factor', 'Factors'))
$TAGNAME = @{ battle = 'Battle'; siege = 'Siege'; war = 'War'; campaign = 'Campaign'; revolt = 'Revolt'; revolution = 'Revolution'; crisis = 'Crisis'; treaty = 'Treaty'; peace = 'Peace' }
$TAGS = @(@('battle', 'Battles', @('battle')), @('siege', 'Sieges', @('siege')), @('war', 'Wars & campaigns', @('war', 'campaign')), @('revolt', 'Revolts & revolutions', @('revolt', 'revolution')), @('crisis', 'Crises & tensions', @('crisis')), @('treaty', 'Treaties', @('treaty')), @('peace', 'Peace efforts & congresses', @('peace')))
$SEC = @{ foundation = 'Foundation'; socioeconomy = 'Socioeconomy'; military = 'Military'; governance = 'Governance'; impact = 'Impact'; decline = 'Decline'; summary = 'Summary'
  origins = 'Origins'; beliefs = 'Beliefs'; texts = 'Texts'; spread = 'Spread'; community = 'Community'; legacy = 'Legacy'; structure = 'Grammar'; speakers = 'Speakers'; literature = 'Literature'; change = 'Change'
  # cultures, movements (their keys showed raw until 31 Oct 2026: "aims, people, Summary") and forms of government
  society = 'Society'; arts = 'Arts'; exchange = 'Exchange'; background = 'Background'; aims = 'Aims'; events = 'Events'; people = 'People'; outcomes = 'Outcomes'
  works = 'How it works'; history = 'History'; strengths = 'Strengths'; weaknesses = 'Weaknesses' }
# (religion and language sections share the bits of the state sections in the same place)
$SECBIT = @{ foundation = 1; socioeconomy = 2; military = 4; governance = 8; impact = 16; decline = 32; summary = 64
  origins = 1; beliefs = 2; structure = 2; texts = 4; literature = 4; spread = 8; speakers = 8; community = 16; change = 16; legacy = 32 }
# a profile's address by its kind (shared-data.js PROFILE_KINDS paths): states and empires /empire/, religions
# /religion/, languages /language/; read here because the entry pages link the profiles that mention them
$KINDPATH = @{ religion = 'religion'; language = 'language'; culture = 'culture'; ideology = 'ideology'; work = 'work'; life = 'life'; city = 'city'; battle = 'battle'; fiction = 'fiction'; myth = 'myths'; mythology = 'mythology'; deity = 'god'; movement = 'movement'; government = 'government' }
$PROFURL = @{}
foreach ($m in [regex]::Matches([IO.File]::ReadAllText("$Repo\shared-data.js", $U8), '\{"name": ("(?:[^"\\]|\\.)*"), "region": "[^"]*", "kind": "(\w+)"')) {
  $PROFURL[$JSS.Deserialize($m.Groups[1].Value, [string])] = '/' + $KINDPATH[$m.Groups[2].Value] + '/'
}
# the Mythology section's gods (scripts/myth/deities.js, read by generator.html and here only, not by the pages), with
# their own slug where the name does not give it ("Danu (Hinduism)")
$PROFSLUG = @{}
if (Test-Path "$Repo\scripts\myth\deities.js") {
  foreach ($m in [regex]::Matches([IO.File]::ReadAllText("$Repo\scripts\myth\deities.js", $U8), '\{"name":("(?:[^"\\]|\\.)*"),"region":"[^"]*","kind":"deity"[^}]*\}')) {
    $dn = $JSS.Deserialize($m.Groups[1].Value, [string]); $PROFURL[$dn] = '/god/'
    $ds = [regex]::Match($m.Value, '"slug":"([^"]+)"'); if ($ds.Success) { $PROFSLUG[$dn] = $ds.Groups[1].Value }
  }
}
function ProfUrl([string]$name) { $(if ($PROFURL.ContainsKey($name)) { $PROFURL[$name] } else { '/empire/' }) + $(if ($PROFSLUG.ContainsKey($name)) { $PROFSLUG[$name] } else { [EpochBuild.W]::ToSlug($name) }) }
$ABOUT = @{ person = 'Person'; place = 'Place'; event = 'Event'; conflict = 'Event'; polity = 'Country'; institution = 'Organization'; work = 'CreativeWork'; term = 'DefinedTerm'; idea = 'DefinedTerm'; factor = 'DefinedTerm'; group = 'Thing' }
$REGION = [ordered]@{ 'british-isles' = 'British Isles'; 'france-low-countries' = 'France and the Low Countries'; 'iberia' = 'Iberia'; 'italy' = 'Italy'; 'hre-germany-central-europe' = 'Germany and Central Europe'
  'greece-aegean' = 'Greece and the Aegean'; 'balkans-hungary' = 'Balkans and Hungary'; 'scandinavia-baltic' = 'Scandinavia and the Baltic'; 'poland-lithuania-russia' = 'Poland, Lithuania and Russia'
  'caucasus' = 'Caucasus'; 'anatolia-levant' = 'Anatolia and the Levant'; 'mesopotamia-iran' = 'Mesopotamia and Iran'; 'arabia-gulf' = 'Arabia and the Gulf'; 'egypt-maghreb-sahara' = 'Egypt, North Africa and Sudan'
  'west-africa' = 'West Africa'; 'horn-east-africa' = 'Horn and East Africa'; 'central-southern-africa' = 'Central and Southern Africa'; 'central-asia-steppe' = 'Central Asia and the Steppe'
  'south-asia' = 'South Asia'; 'south-asia-princely-states' = 'Indian princely states'; 'southeast-asia-mainland' = 'Mainland Southeast Asia'; 'maritime-southeast-asia' = 'Maritime Southeast Asia'
  'china-tibet-mongolia' = 'China, Tibet and Mongolia'; 'korea-japan' = 'Korea and Japan'; 'mesoamerica-caribbean' = 'Mesoamerica and the Caribbean'; 'andes-south-america' = 'South America'; 'north-america-oceania' = 'North America and Oceania' }
$REL = @{ 'part-of' = 'was part of'; 'province-of' = 'was a province of'; 'vassal-of' = 'was a vassal of'; 'tributary-to' = 'paid tribute to'; 'protectorate-of' = 'was a protectorate of'; 'colony-of' = 'was a colony of'
  'personal-union-with' = 'in personal union with'; 'successor-of' = 'succeeded'; 'predecessor-of' = 'preceded'; 'conquered-by' = 'was conquered by'; 'split-from' = 'split from'; 'merged-into' = 'merged into' }
$MONTHS = @('January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December')
function RegionLabel([string]$rg) { if ($REGION.Contains($rg)) { $REGION[$rg] } else { (Get-Culture).TextInfo.ToTitleCase(($rg -replace '-', ' ')) } }
function TypeLabel([string]$t) { if ($t) { $t -replace '-', ' ' } else { 'state' } }
function Yr($y) { if ($null -eq $y) { return '?' }; $v = [int][Math]::Round([double]$y); if ($v -lt 0) { "$(-$v) BCE" } else { "$v CE" } }
function Span($n) { (Yr $n['s']) + ' – ' + $(if ($null -eq $n['e']) { 'present' } else { Yr $n['e'] }) }
function SpanShort($s, $e) {   # compact years for titles: 1600–1871, 626–539 BCE, 27 BCE – 476 CE, 1918–present
  if ($null -eq $s) { return '' }
  $a = [int]$s; if ($null -eq $e) { return $(if ($a -lt 0) { "$(-$a) BCE – present" } else { "$a–present" }) }
  $b = [int]$e
  if ($a -lt 0 -and $b -lt 0) { return "$(-$a)–$(-$b) BCE" }; if ($a -lt 0) { return "$(-$a) BCE – $b CE" }
  if ($a -eq $b) { return "$a" }; return "$a–$b"
}
function Century([int]$y) {   # the encyclopedia page's century labels ("4th century BCE", "Undated")
  if ($y -eq [int]::MinValue) { return 'Undated' }
  $n = if ($y -lt 0) { [Math]::Floor(-$y / 100) + 1 } else { [Math]::Floor($y / 100) + 1 }
  $suf = 'th'; $l2 = $n % 100; $l1 = $n % 10
  if ($l2 -lt 11 -or $l2 -gt 13) { if ($l1 -eq 1) { $suf = 'st' } elseif ($l1 -eq 2) { $suf = 'nd' } elseif ($l1 -eq 3) { $suf = 'rd' } }
  return "$n$suf century" + $(if ($y -lt 0) { ' BCE' } else { '' })
}
function CenturySlug([string]$label) { ($label.ToLowerInvariant() -replace '[^a-z0-9]+', '-').Trim('-') }
function CenturyRank([string]$label) {   # sort key: BCE centuries first (descending), then CE, Undated last
  if ($label -eq 'Undated') { return 100000 }
  $n = [int]([regex]::Match($label, '^\d+').Value); if ($label.EndsWith('BCE')) { return - $n } else { return $n }
}
function LicenceUrl([string]$l) {
  if (-not $l) { return $null }
  if ($l -eq 'Public domain') { return 'https://creativecommons.org/publicdomain/mark/1.0/' }
  if ($l -eq 'CC0') { return 'https://creativecommons.org/publicdomain/zero/1.0/' }
  $m = [regex]::Match($l, '^CC (BY(?:-SA|-NC|-ND)*) (\d\.\d)(?: ([a-z]+))?$')
  if ($m.Success) { return 'https://creativecommons.org/licenses/' + $m.Groups[1].Value.ToLowerInvariant() + '/' + $m.Groups[2].Value + '/' + $(if ($m.Groups[3].Success) { $m.Groups[3].Value + '/' } else { '' }) }
  return $null
}

# ── shared page frame ───────────────────────────────────────────────────────────────────────────────────────────────
$THEME = "<script>(function(){try{var t=localStorage.getItem('epoch-theme');if(!t&&window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches)t='light';if(t==='light')document.documentElement.setAttribute('data-theme','light');else if(t==='dark')document.documentElement.setAttribute('data-theme','dark');var s=localStorage.getItem('epoch-skin');if(!s){var d=new Date(),m=d.getUTCMonth(),lm=d.getMonth(),ld=d.getDate();if(m===11||(m===0&&d.getUTCDate()<7))s='winter';if((lm===11&&ld===31)||(lm===0&&ld<3))s='newyear'}if(s&&s!=='classic')document.documentElement.setAttribute('data-skin',s);if(localStorage.getItem('epoch-kids')==='1')document.documentElement.setAttribute('data-kids','1');if(document.documentElement.getAttribute('data-kids')==='1')['nunito-normal-latin','baloo-2-latin'].forEach(function(f){var l=document.createElement('link');l.rel='preload';l.as='font';l.type='font/woff2';l.crossOrigin='anonymous';l.href='/fonts/'+f+'.woff2';document.head.appendChild(l)});}catch(e){}})()</script>"
$THEME0 = "<script>(function(){try{var t=localStorage.getItem('epoch-theme');if(!t&&window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches)t='light';if(t==='light')document.documentElement.setAttribute('data-theme','light');else if(t==='dark')document.documentElement.setAttribute('data-theme','dark');}catch(e){}})()</script>"   # for Stamp, until every page is restamped
# Analytics: the page view is queued at once, gtag.js itself loads after the page has loaded and the browser is idle (it
# cost 250-310 ms of main thread on a phone when it loaded with the page). $GTAG0 is the snippet before Oct 2026:
# pages are hashed with it (Stamp), so changing the snippet dates no page.
$GTAG0 = "<script async src=`"https://www.googletagmanager.com/gtag/js?id=G-B163TLDMP4`"></script>`n<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-B163TLDMP4');</script>"
$GTAG = "<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}(function(){var g='denied';try{if(localStorage.getItem('epoch-consent')==='yes'&&document.documentElement.getAttribute('data-kids')!=='1')g='granted'}catch(e){}gtag('consent','default',{analytics_storage:g,ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'})})();gtag('js',new Date());gtag('config','G-B163TLDMP4');addEventListener('load',function(){(window.requestIdleCallback||setTimeout)(function(){var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=G-B163TLDMP4';document.head.appendChild(s)},{timeout:4000})})</script>"
$ORG = '{"@type":"Organization","name":"The Epoch Institute","url":"' + $SITE + '/","logo":{"@type":"ImageObject","url":"' + $SITE + '/logo.png","width":512,"height":512}}'
function Crumbs($items) {   # items: @(@(name, path or $null), ...); returns @(html, jsonld)
  $li = New-Object Text.StringBuilder; $ld = New-Object Text.StringBuilder; $i = 0
  foreach ($it in $items) {
    $i++; $last = ($i -eq $items.Count)
    if ($last) { [void]$li.Append('<li aria-current="page">' + (Hx $it[0]) + '</li>') } elseif (-not $it[1]) { [void]$li.Append('<li><span>' + (Hx $it[0]) + '</span></li>') } else { [void]$li.Append('<li><a href="' + $it[1] + '">' + (Hx $it[0]) + '</a></li>') }
    if ($i -gt 1) { [void]$ld.Append(',') }
    [void]$ld.Append('{"@type":"ListItem","position":' + $i + ',"name":' + (Js $it[0]) + $(if ($it[1] -and -not $last) { ',"item":' + (Js ($SITE + $it[1])) } else { '' }) + '}')
  }
  return @(('<nav class="ref-crumbs" aria-label="Breadcrumb"><ol>' + $li + '</ol></nav>'), ('{"@type":"BreadcrumbList","itemListElement":[' + $ld + ']}'))
}
# p: hashtable title, desc, path, type (og:type), img (site path), imgW, imgH, card, ld (JSON-LD objects joined by ','), nav, body
# a title that search results show whole (Google cuts them at about 600 px): over 70 characters it first loses the
# Institute's name, which Google shows above the title anyway, then its section label (" — Encyclopedia"), which keeps an
# entry and a state of the same name apart until then (31 Oct 2026: 5,046 titles were longer, the profiles, ladders,
# essays and speeches nearly all)
function FitTitle([string]$t) {
  if ($t.Length -le 70) { return $t }
  $t2 = $t -replace ' — The Epoch Institute$', ''
  if ($t2.Length -le 70) { return $t2 }
  return ($t2 -replace " — (Encyclopedia|States|Great Speeches|Songs in History|Teachers' Corner|Community)$", '')
}
# a name with its years, unless the name already holds them ("Duchy of Estonia (1219-1346)", "1931 Constitution of Ethiopia":
# 488 titles said their years twice)
function NameYears([string]$nm, [string]$yrs) {
  if (-not $yrs) { return $nm }
  $y1 = [regex]::Match($yrs, '\d+').Value
  if ($y1 -and $nm -match ('(?<!\d)' + $y1 + '(?!\d)')) { return $nm }
  return "$nm ($yrs)"
}
# readers' support (Nov 2026): one quiet line at the foot of essays and reading paths (hidden in Kids mode)
$SUPFOOT = '<p class="sup-foot">The Institute is free, independent and without ads. If this was worth your time, <a href="/support" data-ga="support_click" data-ga-src="@@SRC@@">support the Institute</a>.</p>'
$NOIDX = @{}   # the paths written with "noindex, follow" (thin entries and year pages): left out of the sitemaps
function Page($p) {
  $url = $SITE + $p.path; $img = if ($p.img) { $SITE + $p.img } else { "$SITE/images/og/default.jpg" }
  $p.title = FitTitle $p.title
  $w = if ($p.img) { $p.imgW } else { 1200 }; $h = if ($p.img) { $p.imgH } else { 630 }
  $card = if ($p.img -and [int]$w -lt 600) { 'summary' } else { 'summary_large_image' }   # a page picture is a small card; a rendered 1200x630 card is a large one
  $sb = New-Object Text.StringBuilder(8192)
  [void]$sb.Append("<!DOCTYPE html>`n<html lang=`"en`">`n<head>`n$THEME`n<meta charset=`"UTF-8`">`n<meta name=`"viewport`" content=`"width=device-width, initial-scale=1.0`">`n")
  [void]$sb.Append("<meta name=`"theme-color`" content=`"#0b0c10`" media=`"(prefers-color-scheme: dark)`">`n<meta name=`"theme-color`" content=`"#f4efe4`" media=`"(prefers-color-scheme: light)`">`n")
  [void]$sb.Append("<link rel=`"alternate`" type=`"application/rss+xml`" title=`"The Epoch Institute — Research Series`" href=`"/feed.xml`">`n")
  if ($p.path -like '/today-in-history/*') { [void]$sb.Append("<link rel=`"alternate`" type=`"application/rss+xml`" title=`"The Epoch Institute — Today in History`" href=`"/feeds/today.xml`">`n") }
  [void]$sb.Append('<title>' + (Hx $p.title) + "</title>`n")
  [void]$sb.Append("<link rel=`"icon`" href=`"/favicon.svg`" type=`"image/svg+xml`">`n<link rel=`"icon`" href=`"/favicon.ico`" sizes=`"48x48`">`n<link rel=`"apple-touch-icon`" href=`"/apple-touch-icon.png`">`n")
  $robots = if ($p.noindex) { $script:NOIDX[$p.path] = 1; 'noindex, follow' } else { 'index, follow, max-image-preview:large' }
  [void]$sb.Append('<meta name="description" content="' + (Hx $p.desc) + "`">`n<meta name=`"robots`" content=`"$robots`">`n<link rel=`"canonical`" href=`"$url`">`n")
  [void]$sb.Append('<meta property="og:type" content="' + $p.type + "`">`n<meta property=`"og:title`" content=`"" + (Hx $p.title) + "`">`n<meta property=`"og:description`" content=`"" + (Hx $p.desc) + "`">`n")
  [void]$sb.Append("<meta property=`"og:url`" content=`"$url`">`n<meta property=`"og:site_name`" content=`"The Epoch Institute`">`n<meta property=`"og:locale`" content=`"en_GB`">`n")
  [void]$sb.Append("<meta property=`"og:image`" content=`"$img`">`n")
  if ($w -and $h) { [void]$sb.Append("<meta property=`"og:image:width`" content=`"$w`">`n<meta property=`"og:image:height`" content=`"$h`">`n") }
  [void]$sb.Append("<meta name=`"twitter:card`" content=`"$card`">`n<meta name=`"twitter:site`" content=`"@Epoch_Institute`">`n<meta name=`"twitter:image`" content=`"$img`">`n")
  # css/pages.css: the rules of shared.css that these pages and the profiles can use (scripts/split-css.js, run at the end)
  [void]$sb.Append("<link rel=`"stylesheet`" href=`"/css/pages.css`">`n<link rel=`"preload`" href=`"/fonts/crimson-pro-normal-latin.woff2`" as=`"font`" type=`"font/woff2`" crossorigin>`n<link rel=`"preload`" href=`"/fonts/cinzel-normal-latin.woff2`" as=`"font`" type=`"font/woff2`" crossorigin>`n")
  [void]$sb.Append('<script type="application/ld+json">{"@context":"https://schema.org","@graph":[' + $p.ld + "]}</script>`n$GTAG`n</head>`n<body data-nav=`"" + $p.nav + "`">`n`n")
  [void]$sb.Append($p.body)
  # no shared-data.js here: these pages use none of it, and the header search gets the profiles from /search-profiles.js
  [void]$sb.Append("`n<script src=`"/shared-nav.js`" defer></script>`n<script src=`"/enc-page.js`" defer></script>`n</body>`n</html>`n")
  return $sb.ToString()
}
# a page's share poster (images/og/<name>.jpg, drawn by scripts/make-posters.js), when it has been drawn
function Poster([string]$name) { $f = '/images/og/' + $name + '.jpg'; if (Test-Path (Join-Path $Repo ($f.TrimStart('/') -replace '/', '\'))) { $f } else { $null } }
function ArticleLd([string]$headline, [string]$desc, [string]$path, [string]$aboutType, [string]$aboutName, $aka, $image, $same) {
  $about = '{"@type":"' + $aboutType + '","name":' + (Js $aboutName) + $(if ($aka -and @($aka).Count) { ',"alternateName":[' + ((@($aka) | ForEach-Object { Js ([string]$_) }) -join ',') + ']' } else { '' }) +
    $(if ($same -and @($same).Count) { ',"sameAs":[' + ((@($same) | ForEach-Object { Js ([string]$_) }) -join ',') + ']' } else { '' }) + '}'
  return '{"@type":"Article","headline":' + (Js $headline) + ',"description":' + (Js $desc) + ',"url":' + (Js ($SITE + $path)) + ',"mainEntityOfPage":' + (Js ($SITE + $path)) +
    ',"inLanguage":"en-GB","dateModified":"@@MOD@@","author":' + $ORG + ',"publisher":' + $ORG + ',"isPartOf":{"@type":"WebSite","name":"The Epoch Institute","url":"' + $SITE + '/"},"about":' + $about +
    $(if ($image) { ',"image":' + $image } else { '' }) + '}'
}
function ImageLd([string]$path, $w, $h, [string]$artist, [string]$licence, [string]$source) {
  $o = '{"@type":"ImageObject","url":' + (Js ($SITE + $path)) + ',"contentUrl":' + (Js ($SITE + $path))
  if ($w) { $o += ',"width":' + $w + ',"height":' + $h }
  $lu = LicenceUrl $licence; if ($lu) { $o += ',"license":' + (Js $lu) }
  if ($source) { $o += ',"acquireLicensePage":' + (Js $source) }
  if ($artist) { $o += ',"creditText":' + (Js $artist) + ',"creator":{"@type":"Person","name":' + (Js $artist) + '},"copyrightNotice":' + (Js $artist) }
  return $o + '}'
}
function CiteBox([string]$name, [string]$url, [string]$work) {
  $n = Hx $name; $wk = Hx $work
  return '<details class="ref-cite"><summary>Cite this ' + $(if ($work -like '*Encyclopedia') { 'entry' } elseif ($work -eq 'Research Series') { 'essay' } else { 'page' }) + '</summary><dl>' +
    "<dt>APA</dt><dd><span>The Epoch Institute. ($YEAR). $n. In <i>$wk</i>. $url</span> <button type=`"button`" class=`"ref-copy`" data-copy>Copy</button></dd>" +
    "<dt>MLA</dt><dd><span>&#8220;$n.&#8221; <i>$wk</i>, The Epoch Institute, $YEAR, $url. Accessed <span data-today></span>.</span> <button type=`"button`" class=`"ref-copy`" data-copy>Copy</button></dd>" +
    "<dt>Chicago</dt><dd><span>The Epoch Institute. &#8220;$n.&#8221; <i>$wk</i>. $YEAR. $url.</span> <button type=`"button`" class=`"ref-copy`" data-copy>Copy</button></dd>" +
    "<dt>Harvard</dt><dd><span>The Epoch Institute ($YEAR) &#8216;$n&#8217;, <i>$wk</i>. Available at: $url (Accessed: <span data-today></span>).</span> <button type=`"button`" class=`"ref-copy`" data-copy>Copy</button></dd>" +
    '</dl></details>'
}
function Pager([string]$base, [int]$cur, [int]$tot) {   # links: base, base-2, ...
  if ($tot -le 1) { return '' }
  $u = { param($k) if ($k -eq 1) { $base } else { "$base-$k" } }
  $sb = New-Object Text.StringBuilder; [void]$sb.Append('<nav class="ref-pager" aria-label="Pages">')
  if ($cur -gt 1) { [void]$sb.Append('<a rel="prev" href="' + (& $u ($cur - 1)) + '">&larr; Previous</a>') }
  $show = @{}; foreach ($k in (@(1, $tot) + @(($cur - 2)..($cur + 2)))) { if ($k -ge 1 -and $k -le $tot) { $show[[int]$k] = 1 } }
  $prev = 0
  foreach ($k in ($show.Keys | Sort-Object)) {
    if ($prev -and $k - $prev -gt 1) { [void]$sb.Append('<span class="gap">&hellip;</span>') }
    if ($k -eq $cur) { [void]$sb.Append('<span aria-current="page">' + $k + '</span>') } else { [void]$sb.Append('<a href="' + (& $u $k) + '">' + $k + '</a>') }
    $prev = $k
  }
  if ($cur -lt $tot) { [void]$sb.Append('<a rel="next" href="' + (& $u ($cur + 1)) + '">Next &rarr;</a>') }
  return $sb.Append('</nav>').ToString()
}

# ── sitemap state: lastmod changes only when a page's content changes ──────────────────────────────────────────────
$stateFile = "$PSScriptRoot\sitemap-state.tsv"; $SM = @{}
if (Test-Path $stateFile) { foreach ($l in [IO.File]::ReadAllLines($stateFile, $U8)) { $p = $l -split "`t"; if ($p.Count -eq 3) { $SM[$p[0]] = @($p[1], $p[2]) } } }
$SMNEW = @{}; $CHANGED = @{}
function Stamp([string]$path, [string]$content) {   # content may hold @@MOD@@ (dateModified): hashed without it
  # a picture's small copy (images/<folder>/thumbs/, Oct 2026) is the same picture: moving to it dates no page either
  $c = $content.Replace("`r`n", "`n").Replace('/images/encyclopedia/thumbs/', '/images/encyclopedia/').Replace('/images/states/thumbs/', '/images/states/').Replace($GTAG, $GTAG0)
  # the stylesheet a page links (css/<file>.css since Oct 2026, cut from shared.css) is not content either
  $c = [regex]::Replace($c, 'href="/css/[\w-]+\.css"', 'href="/shared.css"')
  $hash = [EpochBuild.W]::Sha1($c.Replace($THEME, ''))   # the head snippet is not content: changing it dates no page
  # until every page has been stamped once without the snippet: a hash of the page with the snippet as it was before Kids mode
  $old = if ($SM.ContainsKey($path) -and $SM[$path][0] -ne $hash) { [EpochBuild.W]::Sha1($c.Replace($THEME, $THEME0)) } else { '' }
  $same = $SM.ContainsKey($path) -and ($SM[$path][0] -eq $hash -or $SM[$path][0] -eq $old)
  if (-not $same) { $CHANGED[$path] = 1 }
  $mod = if ($same) { $SM[$path][1] } else { $TODAY }
  $SMNEW[$path] = @($hash, $mod); return $mod
}
$WROTE = @{}; $NWRITE = 0
function Emit([string]$path, [string]$content) {   # path: site path (/encyclopedia/x); file: repo path
  $mod = Stamp $path $content
  $file = Join-Path $Repo ($path.TrimStart('/') -replace '/', '\'); if ($path.EndsWith('/')) { $file = Join-Path $file 'index' }
  $WROTE[$file.ToLowerInvariant()] = 1
  if ([EpochBuild.W]::WriteIfChanged($file, $content.Replace('@@MOD@@', $mod))) { $script:NWRITE++ }
}
# a generated block (<!-- build:name --> ... <!-- /build:name -->) in a hand-written page
# a block a page may have dropped (the home page of Nov 2026 moved its collections to /research): written when its markers are there
function SetBlockIf([string]$file, [string]$name, [string]$html) { if ([IO.File]::ReadAllText($file, $U8).Contains("<!-- build:$name -->")) { SetBlock $file $name $html } }
function SetBlock([string]$file, [string]$name, [string]$html) {
  $t = [IO.File]::ReadAllText($file, $U8); $a = "<!-- build:$name -->"; $b = "<!-- /build:$name -->"
  $i = $t.IndexOf($a); $j = $t.IndexOf($b); if ($i -lt 0 -or $j -lt $i) { throw "markers $a ... $b missing in $file" }
  $new = $t.Substring(0, $i + $a.Length) + "`n" + $html + "`n" + $t.Substring($j)
  if ([EpochBuild.W]::WriteIfChanged($file, $new)) { $script:NWRITE++ }
}

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Data
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
Say 'reading encyclopedia-data.js'
$lines = [IO.File]::ReadAllLines("$Repo\encyclopedia-data.js", $U8) | Where-Object { $_.StartsWith('  {slug:') }
$sbJ = New-Object Text.StringBuilder(25000000); [void]$sbJ.Append('[')
$first = $true; foreach ($l in $lines) { if (-not $first) { [void]$sbJ.Append(',') }; $first = $false; [void]$sbJ.Append([EpochBuild.W]::QuoteKeys($l.Trim().TrimEnd(','))) }
[void]$sbJ.Append(']'); $RAW = $JSS.DeserializeObject($sbJ.ToString()); $sbJ = $null
$NENT = $RAW.Count; Say "entries: $NENT"
foreach ($bad in 'index', 'browse', 'conflicts', 'glossary') { if (@($RAW | Where-Object { $_['slug'] -eq $bad }).Count) { throw "an entry has the reserved slug '$bad'" } }
# A-Z order (the encyclopedia page's _k sort)
$keys = New-Object 'string[]' $NENT; for ($i = 0; $i -lt $NENT; $i++) { $keys[$i] = [EpochBuild.W]::SortKey([string]$RAW[$i]['name']) }
$ord = [EpochBuild.W]::Order($keys)
$ENT = New-Object 'object[]' $NENT; $BY = @{}
for ($r = 0; $r -lt $NENT; $r++) {
  $d = $RAW[$ord[$r]]; $k = $keys[$ord[$r]]; $etags = @($d['tags'] | Where-Object { $_ })
  # a credit is plain text: decoded once here, so escaping it can never write "&amp;amp;" (scripts/clean-credits.ps1)
  if ($d['credit'] -and $d['credit']['artist']) { $d['credit']['artist'] = [Net.WebUtility]::HtmlDecode([string]$d['credit']['artist']) }
  $e = [pscustomobject]@{ i = $r; slug = [string]$d['slug']; name = [string]$d['name']; type = [string]$d['type']; sub = [string]$d['subtype']; aka = @($d['aka'] | Where-Object { $_ }); dates = [string]$d['dates']
    desc = [string]$d['desc']; img = [string]$d['img']; cr = $d['credit']; tags = $etags; war = [string]$d['war']; emp = @($d['empires'] | Where-Object { $_ }); k = $k
    L = $(if ($k -and $k[0] -ge [char]'a' -and $k[0] -le [char]'z') { [string]$k[0] } else { '0-9' }); conflict = ($etags.Count -gt 0); year = [EpochBuild.W]::YearOf([string]$d['dates']) }
  $ENT[$r] = $e; $BY[$e.slug] = $e
}
$RAW = $null
function KindOf($e) { if ($e.conflict) { 'conflict' } else { $e.type } }
function TagLabel($e) { ($e.tags | ForEach-Object { if ($TAGNAME.ContainsKey($_)) { $TAGNAME[$_] } else { $_ } }) -join ' · ' }
function TagGroup($e) { foreach ($g in $TAGS) { foreach ($tg in $e.tags) { if ($g[2] -contains $tg) { return $g[0] } } }; return $null }   # first group (in $TAGS order) the entry belongs to
function TypeLine($e) { if ($e.conflict) { (TagLabel $e) + $(if ($e.dates) { ' · ' + $e.dates } else { '' }) } elseif ($SING.ContainsKey($e.type)) { $SING[$e.type] } else { $e.type } }
# an entry without a picture: a small sign of its kind (shared.css .ph-person, .ph-conflict, ...) instead of a blank square
function PhSpan($e) { '<span class="ph ph-' + $(if ($e.conflict) { 'conflict' } else { [string]$e.type }) + '" aria-hidden="true"></span>' }
# a picture shown at 56 px or less (list tiles, speech portraits on the index, chart avatars) uses its 112 px copy in
# images/<folder>/thumbs/ (scripts/make-thumbs.ps1, run above); a picture without one keeps the full file
$THUMBSET = New-Object 'Collections.Generic.HashSet[string]'
foreach ($thDir in 'encyclopedia', 'states', 'societies') { if (Test-Path "$Repo\images\$thDir\thumbs") { foreach ($thFile in [IO.Directory]::GetFiles("$Repo\images\$thDir\thumbs", '*.jpg')) { [void]$THUMBSET.Add("/images/$thDir/" + [IO.Path]::GetFileName($thFile)) } } }
function ThumbOf([string]$img) { if ($THUMBSET.Contains($img)) { $img.Insert($img.LastIndexOf('/') + 1, 'thumbs/') } else { $img } }

Say 'reading encyclopedia-links.js'
$elText = [IO.File]::ReadAllText("$Repo\encyclopedia-links.js", $U8)
$i0 = $elText.IndexOf('var ENC_LINKS = ') + 16; $i1 = $elText.IndexOf("};`n", $i0); if ($i1 -lt 0) { $i1 = $elText.IndexOf("};`r`n", $i0) }
$EL = $JSS.DeserializeObject($elText.Substring($i0, $i1 - $i0 + 1)); $elText = $null
$ROWS = $EL['e']; $FS = if ($EL.ContainsKey('fs')) { [int]$EL['fs'] } else { $ROWS.Count }
$Y = @{}; foreach ($kv in $EL['y'].GetEnumerator()) { $Y[$kv.Key] = $kv.Value }
# a profile's own entry (ENC_LINKS.self: profile name -> entry slug), so the entry page can link "Full profile"
# each entry's Wikipedia article and Wikidata item (scripts/entry-wikidata.tsv, written by scripts/tools/entry-wikidata.js: kept only where
# something besides the name agrees): the "Read further" line and the sameAs of the JSON-LD
$EWD = @{}; if (Test-Path "$Repo\scripts\entry-wikidata.tsv") { foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\entry-wikidata.tsv", $U8)) { if ($l -and -not $l.StartsWith('#')) { $c = $l.Split("`t"); if ($c.Count -ge 3 -and $c[1] -and $c[2] -match '^Q\d+$') { $EWD[$c[0]] = @($c[1], $c[2], $(if ($c.Count -ge 5 -and $c[4]) { $c[4] } else { 'same' }), $(if ($c.Count -ge 6) { $c[5] } else { '' }), $(if ($c.Count -ge 7 -and $c[6] -match '^\d+$') { [int]$c[6] } else { 0 })) } } } }
function WpUrl([string]$t) { 'https://en.wikipedia.org/wiki/' + ([Uri]::EscapeDataString($t.Replace(' ', '_')) -replace '%2C', ',' -replace '%28', '(' -replace '%29', ')' -replace '%3A', ':' -replace '%27', "'" -replace '%2F', '/') }
$SELFP = @{}; if ($EL.ContainsKey('self')) { foreach ($kv in $EL['self'].GetEnumerator()) { $SELFP[[string]$kv.Value] = [string]$kv.Key } }
# scripts/profile-sameas.js (Nov 2026): a profile's Wikipedia article and Wikidata item, from its own entry
# (ENC_LINKS.self) where that entry is the same subject (entry-wikidata.tsv scope "same"); generator.html puts them in the
# profile's JSON-LD "about" as sameAs: regenerate the profiles after it changes
$psaRows = New-Object Collections.Generic.List[string]
foreach ($kv in ($SELFP.GetEnumerator() | Sort-Object Value)) { $w = $EWD[[string]$kv.Key]; if ($w -and $w[2] -eq 'same') { $psaRows.Add('  ' + (Js ([string]$kv.Value)) + ': [' + (Js (WpUrl $w[0])) + ', ' + (Js ('https://www.wikidata.org/wiki/' + $w[1])) + ']') } }
if ([EpochBuild.W]::WriteIfChanged("$Repo\scripts\profile-sameas.js", "// scripts/profile-sameas.js - written by scripts/build-pages.ps1. Do not edit. Read by generator.html: each profile's Wikipedia and Wikidata (sameAs).`nvar PROFILE_SAMEAS = {`n" + ($psaRows -join ",`n") + "`n};`n")) { $NWRITE++ }
$KW = New-Object 'System.Collections.Generic.Dictionary[string,System.Collections.Generic.List[object]]'; $nPat = 0; $ALWAYS = New-Object System.Collections.Generic.List[object]
for ($ri = 0; $ri -lt $(if ($SkipEntries) { 0 } else { $FS }); $ri++) {
  $row = $ROWS[$ri]; $rs = [string]$row[0]; $grp = $null
  if ($rs -eq '@g') { $grp = [pscustomobject]@{ m = @($row[2]); p = [string]$row[3] } }
  $pats = $row[1]
  for ($pj = 0; $pj -lt $pats.Count; $pj++) {
    $txt = [string]$pats[$pj][0]; $mode = [int]$pats[$pj][1]
    try { $rx = EncRx $txt $mode } catch { continue }
    $kt = if ($mode -eq 1 -and $txt.EndsWith('y')) { $txt.Substring(0, $txt.Length - 1) } else { $txt }
    $kword = [EpochBuild.W]::LongestWord($kt)
    $c = [pscustomobject]@{ id = [long]$ri * 1000 + $pj; slug = $rs; grp = $grp; rx = $rx; pl = $(if ($mode -ne 1 -and -not $txt.EndsWith('s')) { $txt.Length } else { 0 }) }
    if (-not $kword) { $ALWAYS.Add($c); $nPat++; continue }   # no word of 3+ letters ("Ur", "Wu"): tried on every text
    $lst = $null; if (-not $KW.TryGetValue($kword, [ref]$lst)) { $lst = New-Object System.Collections.Generic.List[object]; $KW[$kword] = $lst }
    $lst.Add($c); $nPat++
  }
}
Say "link patterns: $nPat (keywords $($KW.Count))"

# A person's own name on their own page. $OWNRUN: the entry's names as runs of words (' Josiah Wedgwood | Wedgwood '),
# brackets and a relation's tail ('Mary, mother of Jesus' is ' Mary ') left out. $OWNKEEP: scripts/own-name-links.tsv, the
# pairs where such a run does mean another person. $OWNCUE: a kinship phrase just before the name ('son of the governor').
$OWNRUN = @{}; $OWNKEEP = @{}; $OWNTWONO = @{}
if (Test-Path "$Repo\scripts\own-two-nolink.tsv") { foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\own-two-nolink.tsv", $U8)) { if ($l -and $l[0] -ne '#') { $c = $l.Split("`t"); if ($c.Count -ge 2) { $OWNTWONO[$c[0] + '|' + $c[1]] = 1 } } } }
if (Test-Path "$Repo\scripts\own-name-links.tsv") { foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\own-name-links.tsv", $U8)) { if ($l -and $l[0] -ne '#') { $c = $l.Split("`t"); if ($c.Count -ge 2) { $OWNKEEP[$c[0] + '|' + $c[1]] = 1 } } } }
$OWNKIN = 'son|daughter|grandson|granddaughter|nephew|niece|father|mother|brother|sister|uncle|aunt|cousin|wife|husband|grandfather|grandmother'
$OWNCUE = [regex]('\b(?:(?:' + $OWNKIN + '|widow|heir|successor|descendant) (?:of|to)|(?:[Hh]is|[Hh]er) (?:[a-z]+ ){0,2}(?:' + $OWNKIN + '),?)(?: [^\s.,;:]+){0,4} $')
function OwnWords([string]$s) { return ' ' + (([regex]::Split($s, '[^\p{L}\p{N}''\u2019-]+') | Where-Object { $_ }) -join ' ') + ' ' }
function OwnRuns([string]$slug) {
  if (-not $OWNRUN.ContainsKey($slug)) {
    $oe = $BY[$slug]; $on = New-Object System.Collections.Generic.List[string]
    foreach ($nm in (@($oe.name) + @($oe.aka))) { if ($nm) { $on.Add((OwnWords (([string]$nm -replace '\s*\([^)]*\)', '') -creplace ',? (?:son|daughter|mother|father|wife|husband|brother|sister|widow|consort) of .*$', ''))) } }
    $OWNRUN[$slug] = ($on -join '|')
  }
  return [string]$OWNRUN[$slug]
}

# the encyclopedia page's linkify(): a name several entries share goes to the one that fits the year in the sentence
# or this entry's dates; undecided or a dated event next to a wrong year -> the text is claimed, not linked
function LinkDesc([string]$text, [string]$self, $ctx) {
  $seen = New-Object 'System.Collections.Generic.HashSet[long]'; $list = New-Object System.Collections.Generic.List[object]
  foreach ($w in [EpochBuild.W]::Words($text)) { foreach ($v in [EpochBuild.W]::Variants($w)) { $l = $null; if ($KW.TryGetValue($v, [ref]$l)) { foreach ($c in $l) { if ($seen.Add($c.id)) { $list.Add($c) } } } } }
  foreach ($c in $ALWAYS) { if ($seen.Add($c.id)) { $list.Add($c) } }
  if ($list.Count -eq 0) { return (Hx $text) }
  $cands = New-Object System.Collections.Generic.List[object]; $q = 0
  # a person's own name on their own page: its spans, inside which no other person is linked (a namesake)
  $ownP = [bool]($self -and $BY.ContainsKey($self) -and $BY[$self].type -eq 'person'); $ownSp = New-Object System.Collections.Generic.List[object]
  # the page's own name, matched exactly: another entry never takes that very text by its plural ("Argos", the city's
  # own page, is not the ship Argo with an s); the text is claimed and left plain (29 Nov 2026)
  $ownEx = New-Object 'System.Collections.Generic.HashSet[string]'
  # the first word of the page's own two-word name is not another entry: "Asia" in Anatolia's "Asia Minor", "Latin" in
  # the Latins' "Latin Christians"; the word is claimed and left plain
  $ownTwo = @{}
  if ($self) { foreach ($c in $list) { if (-not $c.grp -and $c.slug -eq $self) { foreach ($m in $c.rx.Matches($text)) { if ($m.Length -gt 0) { [void]$ownEx.Add("$($m.Index):$($m.Index + $m.Length)"); if ($m.Value.Split(' ').Count -eq 2) { $ownTwo[$m.Index] = $m.Index + $m.Value.IndexOf(' ') } } } } } }
  foreach ($c in ($list | Sort-Object id)) {
    if (-not $c.grp -and $c.slug -eq $self) { if ($ownP) { foreach ($m in $c.rx.Matches($text)) { if ($m.Length -gt 0) { $ownSp.Add(@($m.Index, ($m.Index + $m.Length))) } } }; continue }
    foreach ($m in $c.rx.Matches($text)) {
      if ($m.Length -eq 0) { continue }
      # a person is not meant by the plural of their name: "Herders move seasonally" is not Johann Gottfried Herder
      if ($c.pl -and -not $c.grp -and $m.Length -eq $c.pl + 1 -and $m.Value.EndsWith('s') -and $BY.ContainsKey($c.slug) -and $BY[$c.slug].type -eq 'person') { continue }
      $s0 = $m.Index; $e0 = $s0 + $m.Length
      if ($c.grp) { $sl = EncPick @($c.grp.m | Where-Object { $_ -ne $self }) $text $s0 $e0 $ctx $null $Y $c.grp.p }
      elseif (EncOk $c.slug $text $s0 $e0 $Y) { $sl = $c.slug } else { $sl = $null }
      # a match by the plural ("Argo" + s): it gives way to an entry named exactly so, and to the page's own name
      $plm = [int]([bool]$c.pl -and $m.Length -eq $c.pl + 1 -and $m.Value.EndsWith('s'))
      if ($plm -and $ownEx.Contains("${s0}:$e0")) { $sl = $null }
      # ... unless the page is not a person's and the word is a place ("Berlin" in "Berlin Wall", "Aachen" in "Aachen
      # Cathedral"; 30 Nov 2026), the pairs of scripts/own-two-nolink.tsv excepted ("Ain" in "Ain Jalut")
      if ($ownTwo.ContainsKey($s0) -and $ownTwo[$s0] -eq $e0 -and -not ($sl -and -not $script:OWNTWOALL -and -not $ownP -and $BY.ContainsKey($sl) -and $BY[$sl].type -eq 'place' -and -not $OWNTWONO.ContainsKey($self + '|' + $sl))) { $sl = $null }
      $cands.Add([pscustomobject]@{ s = $s0; e = $e0; slug = $sl; q = $q++; plm = $plm })
    }
  }
  $sb = New-Object Text.StringBuilder; $pos = 0; $used = @{}
  foreach ($c in ($cands | Sort-Object @{ e = { $_.s } }, @{ e = { $_.e - $_.s }; Descending = $true }, @{ e = { [int][bool]$_.slug }; Descending = $true }, @{ e = { $_.plm } }, @{ e = { $_.q } })) {
    if ($c.s -lt $pos) { continue }
    if (-not $c.slug) { [void]$sb.Append((Hx $text.Substring($pos, $c.e - $pos))); $pos = $c.e; continue }
    # a name already linked (or without a page) still claims its text, so no shorter name inside it links
    if ($used.ContainsKey($c.slug) -or -not $BY.ContainsKey($c.slug)) { [void]$sb.Append((Hx $text.Substring($pos, $c.e - $pos))); $pos = $c.e; continue }
    if ($ownSp.Count -gt 0 -and $BY[$c.slug].type -eq 'person') { $inOwn = $false; foreach ($osp in $ownSp) { if ($c.s -ge $osp[0] -and $c.e -le $osp[1]) { $inOwn = $true } }; if ($inOwn -and $text.Substring([Math]::Max(0, $c.s - 16), [Math]::Min(16, $c.s)) -match '\b(?:son|daughter|mother|father|wife|husband|brother|sister|widow|consort) of $') { $inOwn = $false }; if ($inOwn) { [void]$sb.Append((Hx $text.Substring($pos, $c.e - $pos))); $pos = $c.e; continue } }
    if ($ownP -and $BY[$c.slug].type -eq 'person' -and -not $OWNKEEP.ContainsKey($self + '|' + $c.slug)) {
      $otx = OwnWords ($text.Substring($c.s, $c.e - $c.s) -replace '[''\u2019]s$', '')
      if ($otx.Length -gt 2 -and (OwnRuns $self).Contains($otx) -and -not $OWNCUE.IsMatch($text.Substring([Math]::Max(0, $c.s - 90), [Math]::Min(90, $c.s)))) { [void]$sb.Append((Hx $text.Substring($pos, $c.e - $pos))); $pos = $c.e; continue }
    }
    $used[$c.slug] = 1
    $tx = $text.Substring($c.s, $c.e - $c.s); $tail = ''
    $pm = [regex]::Match($tx, '([''\u2019]s)$'); if ($pm.Success) { $tail = $pm.Groups[1].Value; $tx = $tx.Substring(0, $tx.Length - $tail.Length) }
    [void]$sb.Append((Hx $text.Substring($pos, $c.s - $pos))).Append('<a class="enc-link" href="/encyclopedia/').Append($c.slug).Append('">').Append((Hx $tx)).Append('</a>').Append((Hx $tail))
    $pos = $c.e
  }
  [void]$sb.Append((Hx $text.Substring($pos))); return $sb.ToString()
}

Say 'reading the states register'
$POL = ReadJson "$Repo\data\polities.json"; $NODE = @{}; foreach ($n in $POL['nodes']) { $NODE[[string]$n['id']] = $n }
foreach ($bad in 'index', 'browse') { if ($NODE.ContainsKey($bad)) { throw "a state has the reserved id '$bad'" } }
function StateUrl($n) { if ($n['p']) { [string]$n['p'] } else { '/state/' + $n['id'] } }
$ADJ = @{}; foreach ($n in $POL['nodes']) { $ADJ[[string]$n['id']] = New-Object System.Collections.Generic.List[object] }
foreach ($l in $POL['links']) { $s = [string]$l['s']; $t = [string]$l['t']; if ($NODE.ContainsKey($s) -and $NODE.ContainsKey($t)) { $ADJ[$s].Add($l); $ADJ[$t].Add($l) } }
$STX = @{}; foreach ($f in Get-ChildItem "$Repo\data\states" -Filter *.json) { foreach ($kv in (ReadJson $f.FullName).GetEnumerator()) { $STX[$kv.Key] = $kv.Value } }
$ES = ReadJson "$Repo\data\enc-states.json"; $ESM = $ES['m']; $ESP = $ES['p']
# entry -> states whose histories link it (all, from the state texts), for the fallback "see also"
$entStates = @{}; $stIdx = @{}
foreach ($kv in $STX.GetEnumerator()) {
  $txt = [string]$kv.Value['o'] + ' ' + [string]$kv.Value['r'] + ' ' + [string]$kv.Value['e']
  foreach ($m in [regex]::Matches($txt, '\[\[e:([^|\]]+)\|')) {
    $sl = $m.Groups[1].Value; if (-not $BY.ContainsKey($sl)) { continue }
    if (-not $stIdx.ContainsKey($kv.Key)) { $stIdx[$kv.Key] = $stIdx.Count }
    if (-not $entStates.ContainsKey($sl)) { $entStates[$sl] = New-Object 'System.Collections.Generic.HashSet[int]' }
    [void]$entStates[$sl].Add($stIdx[$kv.Key])
  }
}

Say 'see also'
$empId = @{}; $empArr = New-Object 'int[][]' $NENT; $maskArr = New-Object 'int[][]' $NENT; $imgArr = New-Object 'bool[]' $NENT; $grpArr = New-Object 'int[][]' $NENT
foreach ($e in $ENT) {
  $ids = New-Object System.Collections.Generic.List[int]; $mk = New-Object System.Collections.Generic.List[int]
  foreach ($m in $e.emp) { $nm = [string]$m['name']; if (-not $empId.ContainsKey($nm)) { $empId[$nm] = $empId.Count }; $ids.Add($empId[$nm]); $b = 0; foreach ($s in @($m['sections'])) { if ($SECBIT.ContainsKey([string]$s)) { $b = $b -bor $SECBIT[[string]$s] } }; $mk.Add($b) }
  $empArr[$e.i] = $ids.ToArray(); $maskArr[$e.i] = $mk.ToArray(); $imgArr[$e.i] = [bool]$e.img
  if ($entStates.ContainsKey($e.slug)) { $grpArr[$e.i] = [int[]]@($entStates[$e.slug]) } else { $grpArr[$e.i] = New-Object 'int[]' 0 }
}
$SEE = [EpochBuild.W]::SeeAlso($empArr, $maskArr, $imgArr, $empId.Count, 8)
$SEE2 = [EpochBuild.W]::CoMentioned($grpArr, $imgArr, $stIdx.Count, 8)
$KIDS = @{}; foreach ($e in $ENT) { if ($e.war -and $BY.ContainsKey($e.war)) { if (-not $KIDS.ContainsKey($e.war)) { $KIDS[$e.war] = New-Object System.Collections.Generic.List[object] }; $KIDS[$e.war].Add($e) } }
$IMGSZ = @{}
function ImgSize([string]$path) { if (-not $path) { return $null }; if (-not $IMGSZ.ContainsKey($path)) { $IMGSZ[$path] = [EpochBuild.W]::JpegSize((Join-Path $Repo ($path.TrimStart('/') -replace '/', '\'))) }; return $IMGSZ[$path] }

# A-Z pages: 100 entries a page, per letter
$LETTERS = @('0-9') + @([char[]](97..122) | ForEach-Object { [string]$_ }); $PER = 100
$byLetter = @{}; foreach ($L in $LETTERS) { $byLetter[$L] = New-Object System.Collections.Generic.List[object] }
foreach ($e in $ENT) { $byLetter[$e.L].Add($e) }
$PAGEOF = @{}   # slug -> browse path
foreach ($L in $LETTERS) { $lst = $byLetter[$L]; for ($i = 0; $i -lt $lst.Count; $i++) { $pg = [Math]::Floor($i / $PER) + 1; $PAGEOF[$lst[$i].slug] = '/encyclopedia/browse/' + $L + $(if ($pg -gt 1) { "-$pg" } else { '' }) } }
function LetterLabel([string]$L) { if ($L -eq '0-9') { '0–9' } else { $L.ToUpperInvariant() } }
# conflicts by century
$CENT = @{}; foreach ($e in $ENT) { if ($e.conflict) { $c = Century $e.year; if (-not $CENT.ContainsKey($c)) { $CENT[$c] = New-Object System.Collections.Generic.List[object] }; $CENT[$c].Add($e) } }
$CENTORDER = @($CENT.Keys | Sort-Object { CenturyRank $_ })

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Maps, countries and centuries (prepared here: the entry and state pages link to them)
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
Say 'maps, countries and centuries'
if (-not ('EpochGeo.G' -as [type])) { Add-Type -TypeDefinition ([IO.File]::ReadAllText("$PSScriptRoot\lib\geo.cs")) }
$INV = [Globalization.CultureInfo]::InvariantCulture
$LAND = ReadJson "$Repo\data\land.json"; $GEOD = ReadJson "$Repo\data\geo.json"
$RINGS = New-Object 'System.Collections.Generic.List[double[]]'; $BOXES = New-Object 'System.Collections.Generic.List[double[]]'
$CTRY = @{}   # a present-day country -> its outline record (n, ct, lp, bb, ...): its own name first, then its other
              # names, its sovereign's name last (dependencies such as Greenland carry it too)
$CRING = @{}   # a country's own rings and their boxes (Natural Earth name): the country lit up on its page
foreach ($c in $LAND['countries']) {
  $cr = New-Object 'System.Collections.Generic.List[double[]]'; $cb = New-Object 'System.Collections.Generic.List[double[]]'
  foreach ($r in $c['r']) { $d = [EpochGeo.G]::FromInts([object[]]$r, 100); $bx = [EpochGeo.G]::Bbox($d); $RINGS.Add($d); $BOXES.Add($bx); $cr.Add($d); $cb.Add($bx) }
  $CRING[[string]$c['n']] = @($cr, $cb)
  $CTRY[[string]$c['n']] = $c
}
foreach ($c in $LAND['countries']) { foreach ($nm in @($c['names'])) { if ($nm -and -not $CTRY.ContainsKey([string]$nm)) { $CTRY[[string]$nm] = $c } } }
foreach ($c in $LAND['countries']) { $nm = [string]$c['sov']; if ($nm -and -not $CTRY.ContainsKey($nm)) { $CTRY[$nm] = $c } }
$MAPH = [EpochGeo.G]::P(0, -58)[1]   # maps run from the Arctic to 58 degrees south (no Antarctica)
# state positions in plane units: the capital or the state's own point (Wikidata); approximate ones (the centre of a
# present-day country) are spread on a small spiral so they do not sit on one another
$STATEXY = @{}; $apN = @{}
foreach ($id in @($GEOD.Keys | Sort-Object)) {
  $g = $GEOD[$id]; $pxy = [EpochGeo.G]::P([double]$g[1], [double]$g[0]); $ap = ([int]$g[2] -eq 9 -or [int]$g[2] -eq 5)
  if ($ap) { $k0 = [string][Math]::Round($pxy[0]) + ',' + [Math]::Round($pxy[1]); $kk = [int]$apN[$k0]; $apN[$k0] = $kk + 1; if ($kk) { $rr = 0.55 * [Math]::Sqrt($kk); $an = $kk * 2.39996; $pxy = @(($pxy[0] + $rr * [Math]::Cos($an)), ($pxy[1] + $rr * [Math]::Sin($an))) } }
  $STATEXY[$id] = @([double]$pxy[0], [double]$pxy[1], $ap, [int]$g[2])   # x, y, approximate, source (scripts/fetch-geo.ps1)
}
# ── Globes (27 Nov 2026; the user: "All maps in the spherical or globe format, no flat maps"). Every small map is an
# orthographic view: the land of a view is a shared picture (maps/globes/<name>.svg, 10000 x 10000, the sphere's radius
# 4900), the dots are projected here onto the same disc (in units of a tenth of that: a disc of radius 490 in a square of
# 1000, written by Fx in tenths as before). World maps are two hemispheres side by side (west.svg centred on 115 W,
# east.svg on 65 E: no present-day country but Iceland's rim and a few Pacific islands is cut); a locator takes the
# globe of a grid of 48 centres (every 30 degrees of longitude; 30 S, 0, 30 N, 60 N) nearest its point. ──
$RINGSLL = New-Object 'System.Collections.Generic.List[double[]]'; foreach ($d in $RINGS) { $RINGSLL.Add([EpochGeo.G]::ToLL($d)) }
if (-not (Test-Path "$Repo\maps\globes")) { [void](New-Item -ItemType Directory -Path "$Repo\maps\globes") }
$GLOBEN = 0
function GlobeFile([string]$name, [double]$lng0, [double]$lat0) {
  $svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10000 10000" width="1000" height="1000">' +
    '<defs><radialGradient id="s" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#d9c48a" stop-opacity=".17"/><stop offset=".55" stop-color="#9a8552" stop-opacity=".06"/><stop offset="1" stop-color="#3a2f14" stop-opacity=".22"/></radialGradient></defs>' +
    '<circle cx="5000" cy="5000" r="4900" fill="url(#s)"/>' +
    '<path d="' + [EpochGeo.G]::GlobeGraticule(30, $lng0, $lat0, 4900, 5000, 5000, 0, $null, 1) + '" fill="none" stroke="#9a8552" stroke-opacity=".24" stroke-width="9"/>' +
    '<path d="' + [EpochGeo.G]::GlobeLand($RINGSLL, $lng0, $lat0, 4900, 5000, 5000, 7, 0, $null, 1) + '" fill="#b39a5a" fill-opacity=".22" stroke="#b39a5a" stroke-opacity=".62" stroke-width="13" stroke-linejoin="round"/>' +
    '<circle cx="5000" cy="5000" r="4900" fill="none" stroke="#b39a5a" stroke-opacity=".6" stroke-width="16"/></svg>' + "`n"
  if ([EpochBuild.W]::WriteIfChanged("$Repo\maps\globes\$name.svg", $svg)) { $script:NWRITE++ }; $script:GLOBEN++
}
GlobeFile 'west' -115 0; GlobeFile 'east' 65 0; GlobeFile 'home' 20 -10
foreach ($glo in 0..11) { foreach ($gla in @(-30, 0, 30, 60)) { $gl2 = $glo * 30; GlobeFile ('g' + $gl2.ToString('000') + $(if ($gla -gt 0) { 'n' + $gla } elseif ($gla -lt 0) { 's' + (-$gla) } else { '00' })) $(if ($gl2 -gt 180) { $gl2 - 360 } else { $gl2 }) $gla } }
# the grid globe nearest a point: @(name, lng0, lat0)
function GlobeNear([double]$lng, [double]$lat) {
  $gla = if ($lat -ge 45) { 60 } elseif ($lat -ge 15) { 30 } elseif ($lat -ge -15) { 0 } else { -30 }
  $glo = [int]([Math]::Floor($lng / 30 + 0.5) * 30); if ($glo -lt 0) { $glo += 360 }; if ($glo -ge 360) { $glo -= 360 }
  return @(('g' + $glo.ToString('000') + $(if ($gla -gt 0) { 'n' + $gla } elseif ($gla -lt 0) { 's' + (-$gla) } else { '00' })), [double]$(if ($glo -gt 180) { $glo - 360 } else { $glo }), [double]$gla)
}
function GXY($g, [double]$lng, [double]$lat) { return [EpochGeo.G]::OnGlobe($lng, $lat, [double]$g[1], [double]$g[2], 490, 500, 500) }   # x, y, on the near side 1/0, its cosine
# a point on the two-hemisphere world map (2040 x 1000: the western disc round 500, the eastern round 1540)
function W2XY([double]$lng, [double]$lat) {
  $dl = ($lng - 65) * [Math]::PI / 180
  if ([Math]::Cos($dl) -ge 0) { $q = [EpochGeo.G]::OnGlobe($lng, $lat, 65, 0, 490, 1540, 500) } else { $q = [EpochGeo.G]::OnGlobe($lng, $lat, -115, 0, 490, 500, 500) }
  return @([double]$q[0], [double]$q[1])
}
# every state's place in degrees (back from the plane, so approximate places keep their spiral) and on the world map
$STATELL = @{}; $STATEW = @{}
foreach ($id in $STATEXY.Keys) { $sq = $STATEXY[$id]; $sl = [EpochGeo.G]::Inv([double]$sq[0], [double]$sq[1]); $STATELL[$id] = @([double]$sl[0], [double]$sl[1]); $sw = W2XY $sl[0] $sl[1]; $STATEW[$id] = @([double]$sw[0], [double]$sw[1], $sq[2], $sq[3]) }
function SvgRole([string]$inner) { if ($inner -match '<a ') { 'group' } else { 'img' } }
function MapGlobe($g, [string]$inner, [string]$label, [string]$cls) {   # one globe: $g = @(name, lng0, lat0)
  return '<svg class="map map-globe' + $(if ($cls) { ' ' + $cls } else { '' }) + '" viewBox="0 0 10000 10000" role="' + (SvgRole $inner) + '" aria-label="' + (Hx $label) + '"><image href="/maps/globes/' + $g[0] + '.svg" x="0" y="0" width="10000" height="10000"/>' + $inner + '</svg>'
}
# a locator is a pair (28 Nov 2026): the same shared globe three times as close round the point, cut to a disc (a lens:
# where in the country), and the whole globe small in its corner (where in the world). No further picture is fetched.
# Since 30 Dec 2026 the globe picture is an <img loading="lazy"> under each view's dots, not an SVG <image>: an SVG image
# is fetched with the page (35 KB compressed) though the map stands far below the fold; the browser's own lazy loading
# needs no script. The closer view is the same picture three times as wide, moved so the window shows (left and top in
# per cent of the lens: the viewBox's corner over its width).
function LocPair($g, $pxy, [string]$inner, [string]$label, [string]$near) {
  $nx = [long][Math]::Round([double]$pxy[0] * 10) - 1667; $ny = [long][Math]::Round([double]$pxy[1] * 10) - 1667
  $lpImg = '<img class="loc-img" src="/maps/globes/' + $g[0] + '.svg" alt="" loading="lazy" decoding="async" width="320" height="320"'
  $lpPc = { param([long]$v) (-$v / 33.34).ToString('0.##', [Globalization.CultureInfo]::InvariantCulture) }
  return '<span class="loc-pair"><span class="loc-near">' + $lpImg + ' style="left:' + (& $lpPc $nx) + '%;top:' + (& $lpPc $ny) + '%"><svg class="map map-globe map-near" viewBox="' + $nx + ' ' + $ny + ' 3334 3334" role="img" aria-label="' + (Hx $near) + '">' + $inner + '</svg></span>' +
    '<span class="loc-far">' + $lpImg + '><svg class="map map-globe map-loc" viewBox="0 0 10000 10000" role="' + (SvgRole $inner) + '" aria-label="' + (Hx $label) + '">' + $inner + '</svg></span></span>'
}
function MapWorld([string]$inner, [string]$label, [string]$cls, [string]$attr) {   # the world as two hemispheres ($attr: more attributes, with a leading space)
  return '<svg class="map map-world map-globes' + $(if ($cls) { ' ' + $cls } else { '' }) + '"' + $attr + ' viewBox="0 0 20400 10000" role="' + (SvgRole $inner) + '" aria-label="' + (Hx $label) + '"><image href="/maps/globes/west.svg" x="0" y="0" width="10000" height="10000"/><image href="/maps/globes/east.svg" x="10400" y="0" width="10000" height="10000"/>' + $inner + '</svg>'
}
function Fx([double]$v) { [string][long][Math]::Round($v * 10) }   # maps are written in tenths of a plane unit
function Fd([double]$v) { $v.ToString('0.##', [Globalization.CultureInfo]::InvariantCulture) }   # degrees, 2 dp
function Alive($n, [double]$y) { $s = $n['s']; $e = $n['e']; ($null -ne $s) -and ([double]$s -le $y) -and (($null -eq $e) -or ([double]$e -ge $y)) }
# dots as zero-length strokes (one path per class; the stroke width, in screen pixels, comes from shared.css)
function DotPath([string]$cls, $pts) {   # pts: a list of points (@(, $p) for one); @() is avoided: it fails on New-Object lists
  $sbD = New-Object Text.StringBuilder
  if ($null -ne $pts) { foreach ($q in $pts) { if ($null -ne $q) { [void]$sbD.Append('M').Append((Fx $q[0])).Append(' ').Append((Fx $q[1])).Append('h0') } } }
  if (-not $sbD.Length) { return '' }
  return '<path class="' + $cls + '" d="' + $sbD.ToString() + '"/>'
}
function FitView($pts, [double]$minW, [double]$aspect, [double]$pad) {   # rectangle around points, at least minW wide, w/h = aspect
  $x0 = 1e9; $y0 = 1e9; $x1 = -1e9; $y1 = -1e9
  foreach ($p in $pts) { if ($p[0] -lt $x0) { $x0 = $p[0] }; if ($p[0] -gt $x1) { $x1 = $p[0] }; if ($p[1] -lt $y0) { $y0 = $p[1] }; if ($p[1] -gt $y1) { $y1 = $p[1] } }
  $w = ($x1 - $x0) * (1 + 2 * $pad); $h = ($y1 - $y0) * (1 + 2 * $pad); if ($w -lt $minW) { $w = $minW }; if ($h * $aspect -gt $w) { $w = $h * $aspect } else { $h = $w / $aspect }
  $cx = ($x0 + $x1) / 2; $cy = ($y0 + $y1) / 2
  return [double[]]@(($cx - $w / 2), ($cy - $h / 2), $w, $h)
}

# present-day countries with at least 3 states of the register: /countries/<slug>
$CSTATES = @{}
foreach ($n in $POL['nodes']) { foreach ($m in @($n['mo'] | Where-Object { $_ })) { $m = [string]$m; if (-not $CSTATES.ContainsKey($m)) { $CSTATES[$m] = New-Object System.Collections.Generic.List[object] }; $CSTATES[$m].Add($n) } }
$CPAGE = @{}; foreach ($m in $CSTATES.Keys) { if ($CSTATES[$m].Count -ge 3) { $CPAGE[$m] = [EpochBuild.W]::ToSlug($m) } }
if (@($CPAGE.Values | Group-Object | Where-Object { $_.Count -gt 1 }).Count -or $CPAGE.Values -contains 'index') { throw 'country slugs are not unique' }
function CountryLink([string]$m) { if ($CPAGE.ContainsKey($m)) { '<a href="/countries/' + $CPAGE[$m] + '">' + (Hx $m) + '</a>' } else { Hx $m } }
function TheCountry([string]$m) { if ($m -match '^(United |Bahamas|Central African|Comoros|Cook Islands|Czech|Democratic Republic|Dominican Republic|Gambia|Maldives|Marshall Islands|Netherlands|Philippines|Republic of)') { "the $m" } else { $m } }
# a register state's name in running text: "the" before titles ("the Kingdom of Ndongo", "the People's Republic of
# China"), state nouns ("the Inca Empire", "the Xia dynasty", "the New Republic (Brazil)") and peoples ("the Ligures")
$STATENOUN = 'Kingdoms?|Duchy|Grand Duchy|Archduchy|Principality|County|Republic|State|Lordship|(Prince-)?(Arch)?[Bb]ishopric|Sultanate|Emirate|Colony|colony|Commonwealth|Chiefdom|chiefdom|Province|Canton|Khanate|Khaganate|Caliphate|Empire|Federation|Union|Confederation|Confederacy|Protectorate|Viceroyalty|Captaincy|Earldom|Marquisate|Margraviate|Landgraviate|Electorate|Imamate|Mandate|Territory|Dominion|Tsardom|Despotate|Exarchate|Judicate|Taifa|Beylik|Regency|Satrapy|Settlement|Presidency|Shogunate|[Dd]ynasty|League|Horde|Raj|Banate|Governorate|Company|Order'
function StateThe($n) {
  [string]$s = $n['n']; [string]$t = $n['t']
  $c = TheCountry $s; if ($c -ne $s) { return $c }
  if ($s -match ('^(?:[A-Z][\w''-]* ){0,3}(?:' + $STATENOUN + ') of\b') -or $s -match ('\b(?:' + $STATENOUN + ')(?:\s*\([^)]*\))?$')) { return "the $s" }
  if ($s -notmatch ' ' -and ($t -match 'tribal|tribe|people' -or $s -match '(ans|ians|ii|ites)$') -and $s -match '(s|i|ae)$') { return "the $s" }
  return $s
}

# centuries: /centuries/<slug> (the encyclopedia's century labels: 13th century = 1200-1299, 5th century BCE = 499-400 BCE)
function CentRange([string]$label) { $n = [int]([regex]::Match($label, '^\d+').Value); if ($label.EndsWith('BCE')) { return @((-$n * 100 + 1), (-($n - 1) * 100)) }; return @((($n - 1) * 100), ($n * 100 - 1)) }
function CentMid([string]$label) { $r = CentRange $label; [int][Math]::Round(($r[0] + $r[1]) / 2.0) }
function CentDecades([string]$label) {   # "the 1200s", "the 400s BCE"
  $n = [int]([regex]::Match($label, '^\d+').Value); if ($n -eq 1) { return $(if ($label.EndsWith('BCE')) { 'the years 99–1 BCE' } else { 'the years 1–99' }) }
  return 'the ' + (($n - 1) * 100) + 's' + $(if ($label.EndsWith('BCE')) { ' BCE' } else { '' })
}
function CentTitle([string]$label) { $label.Substring(0, 1).ToUpperInvariant() + $label.Substring(1) }
# when an entry belongs to: an event's (or work's, place's ...) first year; a person's working life (birth-death:
# two thirds of the way; reign or "fl.": the middle; "d.": ten years before; "b.": 35 years after)
$EYRS = @{}; $ENTCENT = @{}; $EAT = @{}   # EAT: the year itself, for "Meanwhile in the world"
foreach ($e in $ENT) {
  $sp = [EpochBuild.W]::Span($e.dates); if (-not $sp) { continue }
  $EYRS[$e.slug] = $sp; $lo = $sp[0]; $hi = $sp[1]
  if ($e.type -eq 'person') {
    $at = if ($e.dates -match '^\s*(r\.|fl\.)') { ($lo + $hi) / 2 } elseif ($e.dates -match '^\s*(d\.|died)') { $hi - 10 } elseif ($e.dates -match '^\s*(b\.|born)') { $lo + 35 } elseif ($hi -gt $lo) { $lo + ($hi - $lo) * 0.65 } else { $lo }
  } else { $at = $lo }
  if ($at -gt $YEAR) { continue }
  $ENTCENT[$e.slug] = Century ([int][Math]::Floor($at)); $EAT[$e.slug] = [int][Math]::Floor($at)
}
$CSTAT = @{}   # century -> alive, founded, ended (node lists), entries (list)
function CentOf($y) { if ($null -eq $y) { return $null }; Century ([int][Math]::Round([double]$y)) }
$allCents = New-Object System.Collections.Generic.List[string]
for ($cn = 30; $cn -ge 1; $cn--) { $allCents.Add("$(Century (-($cn - 1) * 100 - 50))") }
for ($cn = 1; $cn -le 21; $cn++) { $allCents.Add("$(Century (($cn - 1) * 100 + 50))") }
foreach ($c in $allCents) { $CSTAT[$c] = @{ alive = New-Object System.Collections.Generic.List[object]; founded = New-Object System.Collections.Generic.List[object]; ended = New-Object System.Collections.Generic.List[object]; ents = New-Object System.Collections.Generic.List[object] } }
foreach ($n in $POL['nodes']) {
  if ($null -eq $n['s']) { continue }; $s0 = [double]$n['s']; $e0 = if ($null -eq $n['e']) { [double]$YEAR } else { [double]$n['e'] }
  foreach ($c in $allCents) { $r = CentRange $c; if ($s0 -le $r[1] -and $e0 -ge $r[0]) { $CSTAT[$c].alive.Add($n) } }
  $cf = CentOf $s0; if ($CSTAT.ContainsKey($cf)) { $CSTAT[$cf].founded.Add($n) }
  if ($null -ne $n['e']) { $ce = CentOf $n['e']; if ($CSTAT.ContainsKey($ce)) { $CSTAT[$ce].ended.Add($n) } }
}
foreach ($e in $ENT) { $c = $ENTCENT[$e.slug]; if ($c -and $CSTAT.ContainsKey($c)) { $CSTAT[$c].ents.Add($e) } }
# a page for every century from the first with ten states alive (or 25 dated entries) to the present one
$CENTPAGES = New-Object System.Collections.Generic.List[string]; $started = $false
foreach ($c in $allCents) { if (-not $started -and ($CSTAT[$c].alive.Count -ge 10 -or $CSTAT[$c].ents.Count -ge 25)) { $started = $true }; if ($started) { $CENTPAGES.Add($c) } }
$CENTSET = @{}; foreach ($c in $CENTPAGES) { $CENTSET[$c] = 1 }
function CentLink([string]$c, [string]$text) { if ($c -and $CENTSET.ContainsKey($c)) { '<a href="/centuries/' + (CenturySlug $c) + '">' + (Hx $(if ($text) { $text } else { $c })) + '</a>' } else { Hx $(if ($text) { $text } else { $c }) } }
Say "countries with pages: $($CPAGE.Count); century pages: $($CENTPAGES.Count) ($($CENTPAGES[0]) - $($CENTPAGES[-1])); placed states: $($STATEXY.Count)"

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Encyclopedia entry pages
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Great Speeches are read here so that each entry page can list the speeches that name it: as speaker, as a
# connected entry or as something a speech led to (their own pages are written further down)
$spText = [IO.File]::ReadAllText("$Repo\speeches-data.js", $U8); $i0 = $spText.IndexOf('var SPEECHES = ') + 15; $i1 = $spText.LastIndexOf('];')
# QuoteKeys quotes a key only right after { or , - so drop the line breaks first (no string value holds one)
$SPS = @($JSS.DeserializeObject([EpochBuild.W]::QuoteKeys($spText.Substring($i0, $i1 - $i0 + 1).Replace("`r", '').Replace("`n", '')))); $spText = $null
# by year, and within a year in file order (Sort-Object is not stable; the file lists each year's speeches by date)
for ($k = 0; $k -lt $SPS.Count; $k++) { $SPS[$k]['_n'] = $k }
$SPS = @($SPS | Sort-Object @{ e = { [double]$_['year'] } }, @{ e = { [int]$_['_n'] } })
$SPBY = @{}
foreach ($spx in $SPS) {
  $spRefs = @([string]$spx['speakerSlug']) + @(@($spx['links']) + @($spx['led']) | ForEach-Object { if ([string]$_ -match '^/encyclopedia/([^|]+)\|') { $Matches[1] } })
  foreach ($spRef in ($spRefs | Where-Object { $_ } | Select-Object -Unique)) { if (-not $SPBY.ContainsKey($spRef)) { $SPBY[$spRef] = New-Object Collections.Generic.List[object] }; $SPBY[$spRef].Add($spx) }
}
# Songs in History are read here for the same reason: an entry page lists the songs that name it among their people,
# places and events. scripts/songs/make-data.js checks the song files, texts and performances and writes songs.json
# (it stops the build on a problem); their pages are written further down ("Songs in History").
$songExe = (Get-Command node -ErrorAction SilentlyContinue).Source; if (-not $songExe) { $songExe = "$env:LOCALAPPDATA\epoch-tools\node\node.exe" }
foreach ($songL in (& $songExe "$PSScriptRoot\songs\make-data.js")) { Say $songL }
if ($LASTEXITCODE) { throw 'Songs in History: scripts/songs/make-data.js found problems (above)' }
$SONGS = @($JSS.DeserializeObject([IO.File]::ReadAllText("$PSScriptRoot\songs\songs.json", $U8)))
# speeches and songs of the same person (Nov 2026): a song that names a speech's speaker among its people or events, so
# the speech page lists the song and the song page the speech (names compared whole, ignoring case)
$SPSONGS = @{}; $SGSPEECH = @{}; $spBySpeaker = @{}
foreach ($spx in $SPS) { $spk = ([string]$spx['speaker']).ToLowerInvariant(); if (-not $spBySpeaker.ContainsKey($spk)) { $spBySpeaker[$spk] = New-Object System.Collections.Generic.List[object] }; $spBySpeaker[$spk].Add($spx) }
foreach ($sgx in $SONGS) {
  foreach ($nmx in @(@($sgx['people']) + @($sgx['events']) | Where-Object { $_ } | Select-Object -Unique)) {
    $spk = ([string]$nmx).ToLowerInvariant(); if (-not $spBySpeaker.ContainsKey($spk)) { continue }
    foreach ($spx in $spBySpeaker[$spk]) {
      if (-not $SPSONGS.ContainsKey([string]$spx['slug'])) { $SPSONGS[[string]$spx['slug']] = New-Object System.Collections.Generic.List[object] }; $SPSONGS[[string]$spx['slug']].Add($sgx)
      if (-not $SGSPEECH.ContainsKey([string]$sgx['slug'])) { $SGSPEECH[[string]$sgx['slug']] = New-Object System.Collections.Generic.List[object] }; $SGSPEECH[[string]$sgx['slug']].Add($spx)
    }
  }
}
# a name the songs give (a person, place or event) links the entry of exactly that name, when only one entry has it
$SONGNAME = @{}
foreach ($e in $ENT) { $songK = $e.name.ToLowerInvariant(); if ($SONGNAME.ContainsKey($songK)) { $SONGNAME[$songK] = '' } else { $SONGNAME[$songK] = $e.slug } }
# a song's year as a short label: "c. 1400 BCE", "c. 1250", "1792" (circa where its date says so, or before 1000)
function SongYear($sg) { if ($sg['undated']) { return 'date unknown' }; $y = [int]$sg['year']; $(if ($y -lt 1000 -or [string]$sg['date'] -match '(?i)\bc\.|centur|circa|traditional') { 'c. ' } else { '' }) + $(if ($y -lt 0) { "$(-$y) BCE" } else { "$y" }) }
# the songs of each present-day country (Nov 2026: "Songs from here" on its country history): a song's place, the last
# present-day country named in it as a whole word, as the atlas reads it (data/songs-by-country.json below)
$SONGCTY = @{}
$sgcNames = New-Object Collections.Generic.List[object]
foreach ($k in $CTRY.Keys) { $cn = [string]$CTRY[$k]['n']; if ($CPAGE.ContainsKey($cn)) { $sgcNames.Add(@($k, $cn)) } }
foreach ($so in @($SONGS | Sort-Object { [int]$_['year'] })) {
  $pl = [string]$so['place']; if (-not $pl) { continue }; $best = $null; $bestAt = -1
  foreach ($nm in $sgcNames) { $mm = [regex]::Matches($pl, '(?<![\p{L}])' + [regex]::Escape($nm[0]) + '(?![\p{L}])'); if ($mm.Count -and $mm[$mm.Count - 1].Index -gt $bestAt) { $bestAt = $mm[$mm.Count - 1].Index; $best = $nm[1] } }
  if (-not $best) { continue }
  if (-not $SONGCTY.ContainsKey($best)) { $SONGCTY[$best] = New-Object Collections.Generic.List[object] }
  $SONGCTY[$best].Add($so)
}
# the social ladders of each present-day country (scripts/society-countries.tsv: the society's heartland), for the
# "Social ladders" chips of its history; a country without a page stops the build
$SOCCTY = @{}
foreach ($scL in [IO.File]::ReadAllLines("$Repo\scripts\society-countries.tsv", $U8)) {
  if (-not $scL -or $scL.StartsWith('#')) { continue }; $scC = $scL.Split("`t")
  $scF = "$Repo\scripts\societies\$($scC[0]).txt"; if (-not (Test-Path $scF)) { throw "society-countries.tsv: no ladder $($scC[0])" }
  $scT = [IO.File]::ReadAllText($scF, $U8)
  $scN = [regex]::Match($scT, '(?m)^name:\s*(.+?)\s*$').Groups[1].Value
  $scYr = [int][regex]::Match($scT, '(?m)^year:\s*(-?\d+)').Groups[1].Value
  foreach ($scY in $scC[1].Split('|')) {
    if (-not $CPAGE.ContainsKey($scY)) { throw "society-countries.tsv: no country page for $scY" }
    if (-not $SOCCTY.ContainsKey($scY)) { $SOCCTY[$scY] = New-Object Collections.Generic.List[object] }; $SOCCTY[$scY].Add(@($scC[0], $scN, $scYr))
  }
}
function SongEnt([string]$n) { $k = $n.Trim().ToLowerInvariant(); if ($SONGNAME.ContainsKey($k) -and $SONGNAME[$k]) { $SONGNAME[$k] } else { '' } }
$SONGDAY = @($SONGS | Where-Object { $_['video'] -and $_['kids'] } | Sort-Object { [int]$_['year'] }, { [string]$_['slug'] })
$SONGBY = @{}
foreach ($sg in $SONGS) {
  # the entry of the song itself (God Save the King, the Epic of Gilgamesh), then the names it gives
  foreach ($songN in (@($sg['title']) + @($sg['people']) + @($sg['places']) + @($sg['events']))) {
    $songE = SongEnt ([string]$songN); if (-not $songE) { continue }
    if (-not $SONGBY.ContainsKey($songE)) { $SONGBY[$songE] = New-Object Collections.Generic.List[object] }
    if (-not $SONGBY[$songE].Contains($sg)) { $SONGBY[$songE].Add($sg) }
  }
}

# Years: /years/<y> for every year with enough firm-dated material (6 items, 2 of them events), gathered here so that
# the entry, day and century pages can link to them (the pages are written after the centuries). Only firm years:
# "c. 1450", "1450s" or a reign never put anything on a year. ($y would be $Y, the link years: script-level year
# variables are $yv.)
$HIST = ReadJson "$Repo\data\history.json"
$GLANCE = [ordered]@{}   # profile -> 'At a glance' (empire-glance.js): ev = key events [year text, text]
foreach ($l in [IO.File]::ReadAllLines("$Repo\empire-glance.js", $U8)) {
  $m = [regex]::Match($l, '^\s+"((?:[^"\\]|\\.)*)": (\{.*\}),?\s*$'); if (-not $m.Success) { continue }
  $GLANCE[[regex]::Unescape($m.Groups[1].Value)] = $JSS.DeserializeObject([EpochBuild.W]::QuoteKeys($m.Groups[2].Value))
}
$MINV = [int]::MinValue; $YEARB = @{}
function YB([int]$yv) {   # the year's buckets
  if (-not $YEARB.ContainsKey($yv)) { $h = @{}; foreach ($bk in 'days', 'ents', 'wks', 'born', 'died', 'began', 'ended', 'gl', 'sf', 'se', 'sp') { $h[$bk] = New-Object Collections.Generic.List[object] }; $YEARB[$yv] = $h }
  return $YEARB[$yv]
}
foreach ($e in $ENT) {
  if (-not $e.dates) { continue }
  if ($e.type -eq 'person') {
    $lf = [EpochBuild.W]::Life($e.dates)
    if ($lf[0] -ne $MINV -and $lf[0] -le $YEAR) { (YB $lf[0]).born.Add($e) }
    if ($lf[1] -ne $MINV -and $lf[1] -le $YEAR) { (YB $lf[1]).died.Add($e) }
    continue
  }
  $isEv = ($e.type -eq 'event' -or $e.conflict); if (-not $isEv -and $e.type -ne 'work') { continue }
  $yv = [EpochBuild.W]::Firm($e.dates, $false)
  if ($yv -ne $MINV) { if ($yv -le $YEAR) { if ($isEv) { (YB $yv).ents.Add($e) } else { (YB $yv).wks.Add($e) } }; continue }
  if ($isEv) { $rg2 = [EpochBuild.W]::Range($e.dates); if ($rg2 -and $rg2[0] -ne $MINV -and $rg2[1] -ne $MINV -and $rg2[1] -gt $rg2[0] -and $rg2[0] -le $YEAR) { (YB $rg2[0]).began.Add($e); if ($rg2[1] -le $YEAR) { (YB $rg2[1]).ended.Add($e) } } }
}
foreach ($k in @($HIST.Keys)) { foreach ($ev in $HIST[$k]) { $yv = [int][Math]::Round([double]$ev['year']); if ($yv -ne 0 -and $yv -le $YEAR) { (YB $yv).days.Add(@($k, $ev)) } } }
foreach ($gn in $GLANCE.Keys) { foreach ($gev in @($GLANCE[$gn]['ev'])) { $yv = [EpochBuild.W]::Firm([string]$gev[0], $false); if ($yv -ne $MINV -and $yv -le $YEAR) { (YB $yv).gl.Add(@($gn, [string]$gev[1])) } } }
foreach ($n in $POL['nodes']) {   # states whose years are recorded as firm (x: approximate)
  if ($n['x']) { continue }
  if ($null -ne $n['s']) { $yv = [int][Math]::Round([double]$n['s']); if ($yv -ne 0) { (YB $yv).sf.Add($n) } }
  if ($null -ne $n['e']) { $yv = [int][Math]::Round([double]$n['e']); if ($yv -ne 0) { (YB $yv).se.Add($n) } }
}
foreach ($spx in $SPS) { (YB ([int][Math]::Round([double]$spx['year']))).sp.Add($spx) }
# an entry a day event of the year already names is not listed again beside it: one of the event's links, its name in
# the event's title, or every word of its name there ("Fall of Constantinople": "Constantinople falls to the Ottomans")
$STOPW = @{}; foreach ($w in 'the', 'and', 'von', 'van', 'der', 'des', 'del', 'della') { $STOPW[$w] = 1 }
function NameWords([string]$s) { @(([regex]::Replace($s.ToLowerInvariant(), '\([^)]*\)', ' ') -split '[^\p{L}\p{N}]+') | Where-Object { $_.Length -ge 3 -and -not $STOPW.ContainsKey($_) }) }
function YCovered($yb, $o) {
  if ($yb.cov.ContainsKey($o.slug)) { return $true }
  $nm = $o.name.ToLowerInvariant(); foreach ($t in $yb.tl) { if ($t.Contains($nm)) { return $true } }
  $ws = NameWords $o.name; if ($ws.Count -lt 2) { return $false }
  foreach ($tw in $yb.tw) {
    $all = $true
    foreach ($w in $ws) { $hw = $false; foreach ($x in $tw) { if ($x.StartsWith($w) -or ($x.Length -ge 4 -and $w.StartsWith($x))) { $hw = $true; break } }; if (-not $hw) { $all = $false; break } }
    if ($all) { return $true }
  }
  return $false
}
$YEARSET = New-Object 'System.Collections.Generic.HashSet[int]'
foreach ($yv in @($YEARB.Keys)) {
  $yb = $YEARB[$yv]; $cov = @{}; $tl = New-Object Collections.Generic.List[string]; $tw = New-Object Collections.Generic.List[object]
  foreach ($de in $yb.days) { $tl.Add(([string]$de[1]['title']).ToLowerInvariant()); $tw.Add((NameWords ([string]$de[1]['title']))); foreach ($lk in @($de[1]['links'])) { if ($lk) { $cov[[string]$lk[0]] = 1 } } }
  $yb.cov = $cov; $yb.tl = $tl; $yb.tw = $tw
  $nEv = $yb.days.Count + $yb.gl.Count; foreach ($bk in 'ents', 'began', 'ended') { foreach ($o in $yb[$bk]) { if (-not (YCovered $yb $o)) { $nEv++ } } }
  $nAll = $nEv + $yb.born.Count + $yb.died.Count + $yb.wks.Count + $yb.sf.Count + $yb.se.Count + $yb.sp.Count
  if ($nAll -ge 4 -and $nEv -ge 2) { [void]$YEARSET.Add([int]$yv) }
}
$YEARLIST = @($YEARSET | Sort-Object)
function YearLabel([int]$yv) { if ($yv -lt 0) { "$(-$yv) BCE" } elseif ($yv -lt 1000) { "$yv CE" } else { "$yv" } }
function YearHref([int]$yv) { '/years/' + [EpochBuild.W]::YearSlug($yv) }
Say "year pages: $($YEARLIST.Count) ($(YearLabel $YEARLIST[0]) - $(YearLabel $YEARLIST[-1]))"

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Inventions and discoveries (/inventions, inventions.js), read here so that each entry page can show its place on the
# tree; data/inventions.json, its ?v= (INV_SRC in /inventions), the page's list and scripts/invention-links.js (the
# profiles' "Inventions and discoveries" chips, read by generator.html) are written further down. scripts/inventions.tsv,
# one row a node: slug (an entry), label (the card), category, year (negative BCE), circa (1), date (as shown), place,
# civ (the profiles or entries credited, ';'), people (entry slugs, or '=Name' for someone without one, ';'), also
# (independent origins, 'place|date', ';'), built (the earlier nodes it built on, ','), contested (a note) and source
# (the Wikipedia article the facts were checked against). Stops on an unknown entry, profile, category or parent, a
# parent dated after its child, or a cycle. (Script-level names start with inv: PowerShell's names ignore case.)
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
$INVCATS = [ordered]@{ tools = 'Tools and materials'; farming = 'Farming and food'; building = 'Building and engineering'; transport = 'Transport and navigation'
  weapons = 'Weapons and war'; writing = 'Writing and counting'; science = 'Science and discovery'; chemistry = 'Chemistry'; medicine = 'Medicine and health'
  energy = 'Energy and power'; communication = 'Communication and computing' }
$INVPROF = @{}; foreach ($m in [regex]::Matches([IO.File]::ReadAllText("$Repo\shared-data.js", $U8), '\{"name": ("(?:[^"\\]|\\.)*"), "region": ')) { $INVPROF[$JSS.Deserialize($m.Groups[1].Value, [string])] = 1 }
$INVN = [ordered]@{}; $invBad = New-Object Collections.Generic.List[string]; $invLn = 0
if (Test-Path "$Repo\scripts\inventions.tsv") {
  foreach ($invL in [IO.File]::ReadAllLines("$Repo\scripts\inventions.tsv", $U8)) {
    $invLn++; if (-not $invL.Trim() -or $invL.StartsWith('#')) { continue }
    $invC = $invL.Split("`t"); $invW = "inventions.tsv:$invLn"
    if ($invC.Count -ne 13) { $invBad.Add("$invW`: $($invC.Count) columns, not 13"); continue }
    $invS = $invC[0].Trim()
    if (-not $BY.ContainsKey($invS)) { $invBad.Add("$invW`: no entry '$invS'"); continue }
    if ($INVN.Contains($invS)) { $invBad.Add("$invW`: '$invS' twice"); continue }
    if (-not $INVCATS.Contains($invC[2])) { $invBad.Add("$invW`: category '$($invC[2])'") }
    $invY = 0; if (-not [int]::TryParse($invC[3].Trim(), [ref]$invY)) { $invBad.Add("$invW`: year '$($invC[3])'") }
    if (-not $invC[1].Trim() -or -not $invC[5].Trim()) { $invBad.Add("$invW`: no label or date") }
    $invCiv = New-Object Collections.Generic.List[object]
    foreach ($invT in ($invC[7] -split ';')) { $invT = $invT.Trim(); if (-not $invT) { continue }
      if ($INVPROF.ContainsKey($invT)) { $invCiv.Add(@{ n = $invT; u = (ProfUrl $invT); p = $true }) } elseif ($BY.ContainsKey($invT)) { $invCiv.Add(@{ n = $BY[$invT].name; u = '/encyclopedia/' + $invT; p = $false; s = $invT }) } else { $invBad.Add("$invW`: civ '$invT' is no profile or entry") } }
    $invPpl = New-Object Collections.Generic.List[object]
    foreach ($invT in ($invC[8] -split ';')) { $invT = $invT.Trim(); if (-not $invT) { continue }
      if ($invT.StartsWith('=')) { $invPpl.Add(@{ n = $invT.Substring(1).Trim(); u = '' }) } elseif ($BY.ContainsKey($invT)) { $invPpl.Add(@{ n = $BY[$invT].name; u = '/encyclopedia/' + $invT }) } else { $invBad.Add("$invW`: person '$invT' is no entry") } }
    $invAlso = New-Object Collections.Generic.List[object]
    foreach ($invT in ($invC[9] -split ';')) { $invT = $invT.Trim(); if (-not $invT) { continue }; $invP = $invT -split '\|', 2; $invAlso.Add(@($invP[0].Trim(), $(if ($invP.Count -gt 1) { $invP[1].Trim() } else { '' }))) }
    $INVN[$invS] = [pscustomobject]@{ slug = $invS; label = $invC[1].Trim(); cat = $invC[2]; y = $invY; circa = ($invC[4].Trim() -eq '1'); date = $invC[5].Trim(); place = $invC[6].Trim()
      civ = $invCiv; ppl = $invPpl; also = $invAlso; built = @(($invC[10] -split ',') | ForEach-Object { $_.Trim() } | Where-Object { $_ }); led = New-Object Collections.Generic.List[string]
      contested = $invC[11].Trim(); src = $invC[12].Trim(); e = $BY[$invS] }
  }
  foreach ($invNd in $INVN.Values) {
    foreach ($invP in $invNd.built) {
      if (-not $INVN.Contains($invP)) { $invBad.Add("$($invNd.slug): built on '$invP', not on the tree"); continue }
      if ($INVN[$invP].y -gt $invNd.y) { $invBad.Add("$($invNd.slug) ($($invNd.y)) is built on $invP, dated later ($($INVN[$invP].y))") }
      $INVN[$invP].led.Add($invNd.slug)
    }
  }
  # a cycle would send "Trace the road" round for ever: depth first, a node met again on its own path
  $invState = @{}
  function InvVisit([string]$s, [string]$trail) {
    if ($script:invState[$s] -eq 2) { return }; if ($script:invState[$s] -eq 1) { $script:invBad.Add("cycle:$trail > $s"); return }
    $script:invState[$s] = 1; foreach ($p in $script:INVN[$s].built) { if ($script:INVN.Contains($p)) { InvVisit $p "$trail > $s" } }; $script:invState[$s] = 2
  }
  foreach ($invS in @($INVN.Keys)) { InvVisit $invS '' }
  if ($invBad.Count) { throw ('scripts/inventions.tsv: ' + ($invBad -join '; ')) }
}
function InvChip([string]$s) { $o = $INVN[$s]; '<a class="inv-chip" href="/encyclopedia/' + $s + '">' + (Hx $o.label) + '<span>' + (Hx $o.date) + '</span></a>' }
function InvCredits($nd) {   # people, then the societies and states credited, linked
  @(@($nd.ppl | ForEach-Object { if ($_.u) { '<a href="' + $_.u + '">' + (Hx $_.n) + '</a>' } else { Hx $_.n } }) + @($nd.civ | ForEach-Object { '<a href="' + $_.u + '">' + (Hx $_.n) + '</a>' })) -join ' · '
}

Say 'encyclopedia entry pages'
$nLinks = 0
# every description is linked first, so that an entry no other list reaches can show the entries that mention it and those
# it names (31 Oct 2026: 2,462 entry pages had no "See also" and 2,049 nothing below the description, dead ends for readers
# and crawlers alike)
$DESCH = @{}; $LINKIN = @{}
if (-not $SkipEntries) {
  foreach ($e in $ENT) {
    $encDh = if ($e.desc) { LinkDesc $e.desc $e.slug (EncYears $e.dates) } else { 'Description coming soon.' }
    $DESCH[$e.slug] = $encDh
    foreach ($m in [regex]::Matches($encDh, 'href="/encyclopedia/([a-z0-9-]+)"')) {
      $lt = $m.Groups[1].Value
      if ($lt -ne $e.slug) { if (-not $LINKIN.ContainsKey($lt)) { $LINKIN[$lt] = New-Object Collections.Generic.List[int] }; if (-not $LINKIN[$lt].Contains($e.i)) { $LINKIN[$lt].Add($e.i) } }
    }
  }
}
# Six Degrees (/games#six, Nov 2026): every entry's gold links, the entries its description names, by the first character
# two characters of its slug (data/sixdeg/<cc>.json, fetched as the player moves); scripts/tools/make-six-degrees.js reads them to deal the
# daily puzzles into scripts/six-degrees.tsv (appended, never reordered) and writes sixdeg-data.js (its ?v= into /games)
if (-not $SkipEntries) {
  $sdgBy = @{}
  foreach ($e in $ENT) {
    $sdgL = New-Object Collections.Generic.List[string]
    foreach ($m in [regex]::Matches($DESCH[$e.slug], 'href="/encyclopedia/([a-z0-9-]+)"')) { $sdgV = $m.Groups[1].Value; if ($sdgV -ne $e.slug -and $BY.ContainsKey($sdgV) -and -not $sdgL.Contains($sdgV)) { $sdgL.Add($sdgV) } }
    $sdgC = $e.slug.Substring(0, [Math]::Min(2, $e.slug.Length)); if (-not $sdgBy.ContainsKey($sdgC)) { $sdgBy[$sdgC] = New-Object Collections.Generic.List[string] }
    # slug: [name, dates, 1 if it has a picture, [[linked slug, its name], …]]: the names travel with the links, so a move
    # needs only the next entry's file
    $sdgBy[$sdgC].Add((Js $e.slug) + ':[' + (Js $e.name) + ',' + (Js ([string]$e.dates)) + ',' + $(if ($e.img) { 1 } else { 0 }) + ',[' + ((@($sdgL) | ForEach-Object { '[' + (Js $_) + ',' + (Js $BY[$_].name) + ']' }) -join ',') + ']]')
  }
  New-Item -ItemType Directory -Force "$Repo\data\sixdeg" | Out-Null
  foreach ($sdgC in $sdgBy.Keys) { if ([EpochBuild.W]::WriteIfChanged("$Repo\data\sixdeg\$sdgC.json", '{' + ($sdgBy[$sdgC] -join ',') + '}')) { $NWRITE++ } }
  foreach ($sdgL2 in (& $songExe "$PSScriptRoot\tools\make-six-degrees.js")) { Say $sdgL2 }
  if ($LASTEXITCODE) { throw 'Six Degrees: scripts/tools/make-six-degrees.js failed (above)' }
  $sdgJs = [IO.File]::ReadAllText("$Repo\sixdeg-data.js", $U8); $SIXDV = [EpochBuild.W]::Sha1($sdgJs).Substring(0, 10)
  $sdgG = [IO.File]::ReadAllText("$Repo\games", $U8); $sdgG2 = [regex]::Replace($sdgG, 'sixdeg-data\.js\?v=[0-9a-f]*', "sixdeg-data.js?v=$SIXDV"); if ($sdgG2 -ne $sdgG -and [EpochBuild.W]::WriteIfChanged("$Repo\games", $sdgG2)) { $NWRITE++ }
}
function LinkedNear($e) {   # the entries that mention this one, then those its description names: pictured first, then the most mentioned
  $c = New-Object Collections.Generic.List[int]
  if ($LINKIN.ContainsKey($e.slug)) { foreach ($i in $LINKIN[$e.slug]) { $c.Add($i) } }
  foreach ($m in [regex]::Matches($DESCH[$e.slug], 'href="/encyclopedia/([a-z0-9-]+)"')) { $o = $BY[$m.Groups[1].Value]; if ($o -and $o.i -ne $e.i -and -not $c.Contains($o.i)) { $c.Add($o.i) } }
  $k = 0
  @($c | ForEach-Object { [pscustomobject]@{ i = $_; k = $k++ } } | Sort-Object @{ e = { if ($ENT[$_.i].img) { 0 } else { 1 } } }, @{ e = { -$ENT[$_.i].emp.Count } }, @{ e = { $_.k } } | Select-Object -First 8 | ForEach-Object { $_.i })
}
# "Across the Institute" (Nov 2026): the sentences on other pages that name the entry, quoted with their page
# (scripts/tools/entry-mentions.js reads the built profiles, essays, ladders, speeches, songs, days and states: the last
# build's, which is what readers see). An entry whose own text and quotes stay under $THINW words is "noindex, follow"
# and out of the sitemap. OFF since 8 Nov 2026 ($THINW = 0, $THINY = 0): Search Console's first export showed the short
# entries are what brings readers (316 of the pages marked noindex that morning had 665 clicks and 204,217 impressions
# in three months, more than half the encyclopedia's clicks), so every entry and year page is indexable again. The
# switch stays for a later decision made on Search Console's figures, never on word counts alone.
$THINW = 0; $THINY = 0
$emExe = (Get-Command node -ErrorAction SilentlyContinue).Source; if (-not $emExe) { $emExe = "$env:LOCALAPPDATA\epoch-tools\node\node.exe" }
foreach ($emL in (& $emExe "$PSScriptRoot\tools\entry-mentions.js")) { Say $emL }
if ($LASTEXITCODE) { throw 'scripts/tools/entry-mentions.js failed' }
$EMQ = @{}; foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\entry-mentions.tsv", $U8)) { $i = $l.IndexOf("`t"); if ($i -gt 0) { $EMQ[$l.Substring(0, $i)] = $l.Substring($i + 1) } }
# an entry's title says what it is (Nov 2026): the words after "was a / is an" in its first sentence, up to the first
# clause ("Bamako: Capital and largest city of Mali"); only 2-6 words, never cut inside a list of names or after an
# adjective ("large, ocean-going"); none when the sentence has no such phrase (the title stays "Name — Encyclopedia")
$ELB = @(',', ';', ' who ', ' which ', ' that ', ' where ', ' whose ', ' but ', ' from about ', ' between ', ' during ', ' under ', ' (', ' c. ', ' known as ', ' called ', ' founded ', ' built ', ' made ', ' used ', ' led by ', ' ruled ')
function EntryLabel([string]$d) {
  $first = ([regex]::Split($d, '(?<=[a-z0-9)]\.)\s+(?=[A-Z])'))[0] -replace '\.$', ''
  $m = [regex]::Match($first, '^[^,]{0,90}?\b(?:was|is|were|are) (?:an? |the )(.+)$'); if (-not $m.Success) { return $null }
  $rest = $m.Groups[1].Value; $cut = $rest.Length
  foreach ($b in $ELB) { $i = $rest.IndexOf($b, [StringComparison]::Ordinal); if ($i -ge 0 -and $i -lt $cut) { $cut = $i } }
  $l = $rest.Substring(0, $cut).Trim(); $after = $rest.Substring($cut)
  if ($after -cmatch '^,\s*[A-Z]') { return $null }
  $last = @($l -split ' ')[-1]
  if ($after -cmatch '^,\s*[a-z-]+\s' -and $after -cnotmatch '^, (?:a|an|the|one|which|who|where|whose|founded|built|and)\b' -and $last -cmatch '^[a-z-]+$' -and $last -cnotmatch '(?:er|or|ist|ian|ess|man|men|ite|ism|ty|ion|ate|ry|ure|ce|ship|dom|hood|ment|ness|al|ary|ery|ic)$') { return $null }
  $l = (($l -creplace '\s+(?:of|in|on|at|for|from|to|by|with|and|or)$', '') -replace '\.$', '').Trim()
  $w = @($l -split ' ').Count; if ($w -lt 2 -or $w -gt 6) { return $null }
  return $l.Substring(0, 1).ToUpperInvariant() + $l.Substring(1)
}
# (the people pages and the houses on the entry pages share these)
# what a person's years are: 0 a lifespan, 1 a reign, 2 years of activity, 3 the death, 4 the birth, 5 a century
function SpanKind([string]$d) { if ($d -match '^\s*(r\.|reigned|ruled)') { 1 } elseif ($d -match '^\s*fl\.') { 2 } elseif ($d -match '^\s*d\.') { 3 } elseif ($d -match '^\s*b\.') { 4 } elseif ($d -match 'centur') { 5 } else { 0 } }
function ScaleLbl([int]$yv) { if ($yv -lt 0) { "$(-$yv) BCE" } elseif ($yv -lt 1000) { "$yv CE" } else { "$yv" } }
# a lifespan chart on one scale (as the country timelines): rows of [person record]; dim bars: reigns and years of activity
function LifeChart($rows, [string]$caption) {
  $lo0 = ($rows | ForEach-Object { $_.sp[0] } | Measure-Object -Minimum).Minimum; $hi0 = ($rows | ForEach-Object { $_.sp[1] } | Measure-Object -Maximum).Maximum
  $t0 = [Math]::Floor($lo0 / 25) * 25; $t1 = [Math]::Ceiling($hi0 / 25) * 25; if ($t1 -le $t0) { $t1 = $t0 + 25 }
  if ((($t1 - $t0) % 50) -ne 0) { $t1 += 25 }; $tw = $t1 - $t0   # the middle mark falls on a round year
  $h = '<figure class="pp-chart"><p class="cty-scale" aria-hidden="true"><span>' + (Hx (ScaleLbl $t0)) + '</span><span>' + (Hx (ScaleLbl ([int][Math]::Round(($t0 + $t1) / 2)))) + '</span><span>' + (Hx (ScaleLbl $t1)) + '</span></p><ol class="cty-tl pp-tl">'
  foreach ($rw in $rows) {
    $a = $rw.sp[0]; $b = $rw.sp[1]
    $h += '<li><a href="/encyclopedia/' + $rw.e.slug + '">' + $(if ($rw.e.img) { '<img class="pp-av" src="' + (ThumbOf $rw.e.img) + '" alt="" loading="lazy" width="28" height="28">' } else { '<span class="pp-av"></span>' }) + '<span class="pp-nm"><span class="cty-n">' + (Hx $rw.e.name) + '</span><span class="cty-y">' + (Hx $rw.e.dates) + '</span></span></a><span class="cty-track" aria-hidden="true"><span class="cty-bar ' + $(if ($rw.k -ne 0) { 'pp-dim' } else { 'pp-life' }) + '" style="left:' + (($a - $t0) / $tw * 100).ToString('0.0', $INV) + '%;width:' + ([Math]::Max(0.8, ($b - $a) / $tw * 100)).ToString('0.0', $INV) + '%"></span></span></li>'
  }
  return $h + '</ol><figcaption>' + $caption + '</figcaption></figure>'
}
# where the entry's own sentence gives no label, Wikidata's short description of the same item does (Nov 2026; CC0,
# written to tell namesakes apart: "Elchingen: Municipality in Bavaria, Germany"), from scripts/entry-wddesc.tsv
# (scripts/tools/entry-wddesc.js: e:<slug> for entries, s:<id> for states; kinds, own names and wrong years refused)
$WDDESC = @{}
if (Test-Path "$Repo\scripts\entry-wddesc.tsv") { foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\entry-wddesc.tsv", $U8)) { if ($l -and $l[0] -ne '#') { $i = $l.IndexOf("`t"); if ($i -gt 0) { $WDDESC[$l.Substring(0, $i)] = $l.Substring($i + 1) } } } }
# ruling houses (Nov 2026): the people of the encyclopedia whose Wikidata item names the house's item as their family (P53),
# the Worlds of History each entry belongs to (scripts/world-entries.tsv, written by scripts/tools/make-worlds.js at the end of
# the previous build: a new world reaches the entries' meta lines one build later) and the worlds' titles (scripts/worlds.tsv)
$WORLDOF = @{}; $WORLDT = @{}
if (Test-Path "$Repo\scripts\worlds.tsv") { foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\worlds.tsv", $U8)) { if ($l.StartsWith('@')) { $p = $l.Split("`t"); $WORLDT[$p[0].Substring(1)] = $p[1] } } }
if (Test-Path "$Repo\scripts\world-entries.tsv") { foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\world-entries.tsv", $U8)) { if ($l -and -not $l.StartsWith('#')) { $p = $l.Split("`t"); $WORLDOF[$p[0]] = @($p[1].Split('|') | Where-Object { $WORLDT.ContainsKey($_) }) } } }
# scripts/entry-houses.tsv (scripts/tools/entry-wd-claims.js); "Rulers and members" on the house's entry page, oldest first
$HOUSE = @{}; $HOUSEOF = @{}
if (Test-Path "$Repo\scripts\entry-houses.tsv") {
  foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\entry-houses.tsv", $U8)) {
    if (-not $l -or $l[0] -eq '#') { continue }; $hf = $l.Split("`t"); if (-not $BY.ContainsKey($hf[0])) { continue }
    $hm = @($hf[1].Split('|') | Where-Object { $BY.ContainsKey($_) -and $EYRS.ContainsKey($_) } | Sort-Object @{ e = { $EYRS[$_][0] } }, @{ e = { $_ } })
    if ($hm.Count -lt 3) { continue }; $HOUSE[$hf[0]] = $hm
    foreach ($m in $hm) { if (-not $HOUSEOF.ContainsKey($m)) { $HOUSEOF[$m] = New-Object Collections.Generic.List[string] }; $HOUSEOF[$m].Add($hf[0]) }
  }
}
# family (22 Nov 2026): parents, spouses and children among the person entries (Wikidata P22, P25, P26, P40, read by
# scripts/tools/entry-wd-family.js into scripts/entry-family.tsv): "Family" on a person's page; and the houses' family
# trees (scripts/family-trees.tsv, drawn by scripts/tools/make-family-trees.js, run here so names and dates are the
# entries' own) under "Rulers and members". Script-level names start with FAM / fm (names ignore case).
$FAMPAR = @{}; $FAMKID = @{}; $FAMSP = @{}; $FAMTREE = @{}
if (Test-Path "$Repo\scripts\entry-family.tsv") {
  foreach ($fmL in (& $emExe "$PSScriptRoot\tools\make-family-trees.js")) { Say $fmL }
  if ($LASTEXITCODE) { throw 'scripts/tools/make-family-trees.js failed' }
  foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\entry-family.tsv", $U8)) {
    if (-not $l -or $l[0] -eq '#') { continue }; $fmf = $l.Split("`t"); if ($fmf.Length -lt 3 -or -not $BY.ContainsKey($fmf[1]) -or -not $BY.ContainsKey($fmf[2])) { continue }
    if ($fmf[0] -eq 'p') {
      if (-not $FAMPAR.ContainsKey($fmf[2])) { $FAMPAR[$fmf[2]] = New-Object Collections.Generic.List[object] }; $FAMPAR[$fmf[2]].Add(@($fmf[1], $(if ($fmf.Length -gt 3) { $fmf[3] } else { '?' })))
      if (-not $FAMKID.ContainsKey($fmf[1])) { $FAMKID[$fmf[1]] = New-Object Collections.Generic.List[string] }; $FAMKID[$fmf[1]].Add($fmf[2])
    } elseif ($fmf[0] -eq 's') {
      foreach ($fmPair in @(, @($fmf[1], $fmf[2])) + @(, @($fmf[2], $fmf[1]))) { if (-not $FAMSP.ContainsKey($fmPair[0])) { $FAMSP[$fmPair[0]] = New-Object Collections.Generic.List[string] }; $FAMSP[$fmPair[0]].Add($fmPair[1]) }
    }
  }
  if (Test-Path "$Repo\scripts\family-trees.tsv") { foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\family-trees.tsv", $U8)) { if ($l -and $l[0] -ne '#') { $fmf = $l.Split("`t"); if ($fmf.Length -ge 3 -and $BY.ContainsKey($fmf[0])) { $FAMTREE[$fmf[0]] = @($fmf[1], $fmf[2]) } } } }
}
# How it was fought (the battle profiles' plans, 23 Nov 2026): scripts/tools/make-battle-maps.js writes data/battles and
# scripts/battle-maps.js (read by generator.html) from scripts/battles. The profiles are regenerated after a plan changes.
if (Test-Path "$Repo\scripts\battles") {
  foreach ($bfL in (& $emExe "$PSScriptRoot\tools\make-battle-maps.js")) { Say $bfL }
  if ($LASTEXITCODE) { throw 'How it was fought: scripts/tools/make-battle-maps.js failed (above)' }
}
# Journeys on the Globe (/journeys, 22 Nov 2026): scripts/tools/make-journeys.js writes the page from scripts/journeys
# and scripts/journey-entries.tsv (entry, journey, title): those entries link their journey. Names start with JRN / jr.
$JRNENT = @{}
if (Test-Path "$Repo\scripts\journeys\journeys.tsv") {
  foreach ($jrL in (& $emExe "$PSScriptRoot\tools\make-journeys.js")) { Say $jrL }
  if ($LASTEXITCODE) { throw 'Journeys on the Globe: scripts/tools/make-journeys.js failed (above)' }
  foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\journey-entries.tsv", $U8)) { if ($l -and $l[0] -ne '#') { $jrf = $l.Split("`t"); if ($jrf.Length -ge 3 -and $BY.ContainsKey($jrf[0])) { if (-not $JRNENT.ContainsKey($jrf[0])) { $JRNENT[$jrf[0]] = New-Object Collections.Generic.List[object] }; $JRNENT[$jrf[0]].Add(@($jrf[1], $jrf[2])) } } }
}
function EntryJourney($e) {
  $jrE = $JRNENT[$e.slug]; if (-not $jrE) { return '' }
  $jrOut = ''; foreach ($jrX in $jrE) { $jrOut += '<p class="enc-article-foot enc-journey"><a class="enc-random-link" href="/journeys?j=' + $jrX[0] + '">On the globe, stop by stop: ' + (Hx $jrX[1]) + ' &rarr;</a></p>' }
  return '<section class="enc-journeys">' + $jrOut + "</section>`n"
}
# Myths and Conspiracies (Dec 2026): scripts/tools/make-myth-links.js runs here and writes scripts/myth-entries.tsv (entry,
# myth address, myth name, verdict); the subject's entry page lists the myths told about it. Names start with MYE / mye.
$MYENT = @{}
if (Test-Path "$Repo\scripts\kinds\myths1\about.tsv") {
  foreach ($myeL in (& $emExe "$PSScriptRoot\tools\make-myth-links.js")) { Say $myeL }
  if ($LASTEXITCODE) { throw 'Myths and Conspiracies: scripts/tools/make-myth-links.js failed (above)' }
  foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\myth-entries.tsv", $U8)) { if ($l -and $l[0] -ne '#') { $myeF = $l.Split("`t"); if ($myeF.Length -ge 4 -and $BY.ContainsKey($myeF[0])) { if (-not $MYENT.ContainsKey($myeF[0])) { $MYENT[$myeF[0]] = New-Object Collections.Generic.List[object] }; $MYENT[$myeF[0]].Add(@($myeF[1], $myeF[2], $myeF[3])) } } }
}
function EntryMyths($e) {
  $myeE = $MYENT[$e.slug]; if (-not $myeE) { return '' }
  $myeOut = ''; foreach ($myeX in $myeE) { $myeOut += '<li><a href="/myths/' + $myeX[0] + '">' + (Hx $myeX[1]) + '</a> <span class="kx-v">' + (Hx $myeX[2]) + '</span></li>' }
  return '<section class="enc-myths"><h2 class="enc-section-title">Myths about this</h2><ul class="enc-myth-list">' + $myeOut + "</ul></section>`n"
}
function FamYear([string]$slug) { if ($EYRS.ContainsKey($slug)) { [double]$EYRS[$slug][0] } else { 99999.0 } }
function FamTile([string]$slug, [string]$rel) {
  $o = $BY[$slug]
  '<li><a href="/encyclopedia/' + $o.slug + '">' + $(if ($o.img) { '<img src="' + (ThumbOf $o.img) + '" alt="" loading="lazy" width="44" height="44">' } else { (PhSpan $o) }) + '<span><span class="nm">' + (Hx $o.name) + '</span><span class="tp">' + $rel + $(if ($o.dates) { ' &#183; ' + (Hx $o.dates) } else { '' }) + '</span></span></a></li>'
}
function PersonFamily($e) {
  $fmP = $FAMPAR[$e.slug]; $fmK = $FAMKID[$e.slug]; $fmS = $FAMSP[$e.slug]; if (-not $fmP -and -not $fmK -and -not $fmS) { return '' }
  $fmOut = New-Object Text.StringBuilder
  if ($fmP) { foreach ($fmKind in @('f', 'm', '?')) { foreach ($fmX in $fmP) { if ($fmX[1] -eq $fmKind) { [void]$fmOut.Append((FamTile $fmX[0] $(if ($fmKind -eq 'f') { 'Father' } elseif ($fmKind -eq 'm') { 'Mother' } else { 'Parent' }))) } } } }
  if ($fmS) { foreach ($fmX in @($fmS | Sort-Object @{ e = { FamYear $_ } }, @{ e = { $_ } })) { [void]$fmOut.Append((FamTile $fmX 'Married')) } }
  if ($fmK) { foreach ($fmX in @($fmK | Sort-Object @{ e = { FamYear $_ } }, @{ e = { $_ } })) { [void]$fmOut.Append((FamTile $fmX 'Child')) } }
  return '<section class="enc-family"><h2 class="enc-section-title">Family</h2><ul class="enc-seealso enc-fam">' + $fmOut.ToString() + '</ul><p class="ft-note">Parents, spouses and children as Wikidata records them, among the people of the encyclopedia: not the whole family.</p>' + "</section>`n"
}
# an entry's own point (Wikidata P625 of the same item; a battle's field, a town, a state's seat): "On the map"
$ECOORD = @{}
if (Test-Path "$Repo\scripts\entry-coords.tsv") { foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\entry-coords.tsv", $U8)) { if ($l -and $l[0] -ne '#') { $cf = $l.Split("`t"); $ECOORD[$cf[0]] = @([double]::Parse($cf[1], $INV), [double]::Parse($cf[2], $INV)) } } }
function EntryLocator($e) {
  $ll = $ECOORD[$e.slug]; if (-not $ll -or $ll[0] -lt -57) { return '' }
  $elg = GlobeNear $ll[1] $ll[0]; $pxy = GXY $elg $ll[1] $ll[0]
  $inner = (DotPath 'map-dot-halo' @(, $pxy)) + (DotPath 'map-dot-me' @(, $pxy))
  $yr = if ($EAT.ContainsKey($e.slug)) { '&amp;year=' + $EAT[$e.slug] } else { '' }
  $href = '/atlas?at=' + (Fd $ll[0]) + ',' + (Fd $ll[1]) + $yr
  return '<section class="enc-where"><h2 class="enc-section-title">On the map</h2><figure class="st-locator enc-loc"><a href="' + $href + '" aria-label="' + (Hx "$($e.name) on the atlas") + '">' + (LocPair $elg $pxy $inner "Globe: where $($e.name) lies" "Closer view of the globe round $($e.name)") + '</a><figcaption>' +
    (Fd $ll[0]).TrimStart('-') + '&#176;' + $(if ($ll[0] -lt 0) { 'S' } else { 'N' }) + ', ' + (Fd $ll[1]).TrimStart('-') + '&#176;' + $(if ($ll[1] -lt 0) { 'W' } else { 'E' }) +
    ' (Wikidata). <a href="' + $href + '">What was here' + $(if ($yr) { ' in ' + (Hx (ScaleLbl $EAT[$e.slug])) } else { '' }) + '? &rarr;</a></figcaption></figure></section>' + "`n"
}
# where a person was born and died (Wikidata P19 and P20 of the same item; scripts/entry-places.tsv, written by
# scripts/tools/entry-wd-places.js): "Born and died" on the person's page, with a dot at the birthplace (else at the place
# of death), and "Born here" on the country histories. Script-level names start with EPL / BORN (names ignore case).
$EPLACE = @{}; $BORNCTY = @{}; $CPNAME = @{}; foreach ($cpk in $CPAGE.Keys) { $CPNAME[$CPAGE[$cpk]] = $cpk }
if (Test-Path "$Repo\scripts\entry-places.tsv") {
  foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\entry-places.tsv", $U8)) {
    if (-not $l -or $l[0] -eq '#') { continue }; $epf = $l.Split("`t"); if ($epf.Count -lt 8 -or -not $BY.ContainsKey($epf[0])) { continue }
    if (-not $EPLACE.ContainsKey($epf[0])) { $EPLACE[$epf[0]] = @{} }; $EPLACE[$epf[0]][$epf[1]] = $epf
    if ($epf[1] -eq 'b' -and $epf[6] -and $CPNAME.ContainsKey($epf[6])) { if (-not $BORNCTY.ContainsKey($epf[6])) { $BORNCTY[$epf[6]] = New-Object Collections.Generic.List[object] }; $BORNCTY[$epf[6]].Add($BY[$epf[0]]) }
  }
}
function PlaceHtml($epf) {   # the place, linked to its entry where it has one, and its present-day country
  $pt = if ($epf[7] -and $BY.ContainsKey($epf[7])) { '<a class="enc-link" href="/encyclopedia/' + $epf[7] + '">' + (Hx $epf[3]) + '</a>' } else { Hx $epf[3] }
  if (-not $epf[4]) { $pthe = StateThe @{ n = $epf[3]; t = '' }; if ($pthe -ne $epf[3]) { $pt = 'the ' + $pt } }   # a state named as the place: "born in the Mali Empire"
  if ($epf[6] -and $CPNAME.ContainsKey($epf[6])) { $cn = $CPNAME[$epf[6]]; if ($epf[3] -ne $cn -and -not $epf[3].EndsWith(', ' + $cn)) { $pt += ', in what is now <a href="/countries/' + $epf[6] + '">' + (Hx (TheCountry $cn)) + '</a>' } }
  return $pt
}
function PersonPlaces($e) {
  $pp = $EPLACE[$e.slug]; if (-not $pp) { return '' }
  $pb = $pp['b']; $pdd = $pp['d']; $pdot = if ($pb -and $pb[4]) { $pb } elseif ($pdd -and $pdd[4]) { $pdd } else { $null }
  $txt = ''; if ($pb) { $txt += 'Born in ' + (PlaceHtml $pb) + '. ' }; if ($pdd) { $txt += 'Died in ' + (PlaceHtml $pdd) + '. ' }
  $fig = ''
  if ($pdot) {
    $plat = [double]::Parse($pdot[4], $INV); $plng = [double]::Parse($pdot[5], $INV)
    if ($plat -ge -57) {
      $elg = GlobeNear $plng $plat; $pxy = GXY $elg $plng $plat
      $inner = (DotPath 'map-dot-halo' @(, $pxy)) + (DotPath 'map-dot-me' @(, $pxy))
      $yr = if ($EAT.ContainsKey($e.slug)) { '&amp;year=' + $EAT[$e.slug] } else { '' }
      $href = '/atlas?at=' + (Fd $plat) + ',' + (Fd $plng) + $yr
      $what = if ($pdot[1] -eq 'b') { 'the birthplace' } else { 'the place of death' }
      $fig = '<figure class="st-locator enc-loc"><a href="' + $href + '" aria-label="' + (Hx "$($pdot[3]) on the atlas") + '">' + (LocPair $elg $pxy $inner "Globe: $what of $($e.name)" "Closer view of the globe round $what of $($e.name)") + '</a><figcaption>The dot marks ' + $what + '. <a href="' + $href + '">What was here' + $(if ($yr) { ' in ' + (Hx (ScaleLbl $EAT[$e.slug])) } else { '' }) + '? &rarr;</a></figcaption></figure>'
    }
  }
  return '<section class="enc-where enc-born"><h2 class="enc-section-title">Born and died</h2><p class="enc-born-p">' + $txt + '<span class="enc-born-src">Places as Wikidata records them.</span></p>' + $fig + "</section>`n"
}
# In their words (Nov 2026): the quotations of data/quotes.json (imported word for word by scripts/fetch-quotes.ps1 for
# Who Said It? and Quote Cipher; public-domain texts and translations) on their speakers' entry pages: three, the rest
# folded, each with its work, translator, the note on how the words reach us, and its source. /encyclopedia/quotations
# lists the speakers by age. Script-level names start with QB / qq (names ignore case).
$QBY = @{}
# data/quotes-words.json (fetch-quotes.ps1 -Words): the same, for people the games cannot ask about; shown here only
foreach ($qqF in @('quotes.json', 'quotes-words.json')) { if (-not (Test-Path "$Repo\data\$qqF")) { continue }
  foreach ($qq in @($JSS.DeserializeObject([IO.File]::ReadAllText("$Repo\data\$qqF", $U8)))) {
    $qqs = [string]$qq['speaker']; if (-not $BY.ContainsKey($qqs)) { continue }
    if (-not $QBY.ContainsKey($qqs)) { $QBY[$qqs] = New-Object Collections.Generic.List[object] }; $QBY[$qqs].Add($qq)
  }
}
function QuoteHtml($qq) {
  $qf = Hx ([string]$qq['work']); if ($qq['credit']) { $qf += ' &#183; ' + (Hx ([string]$qq['credit'])) }
  if ($qq['note']) { $qf += ' &#183; ' + (Hx ([string]$qq['note'])) }
  if ($qq['url']) { $qf += ' &#183; <a href="' + (Hx ([string]$qq['url'])) + '" rel="noopener">' + (Hx $(if ($qq['source']) { [string]$qq['source'] } else { 'Source' })) + '</a>' }
  return '<blockquote class="enc-q"><p>&#8220;' + (Hx ([string]$qq['text'])) + '&#8221;</p><footer>' + $qf + '</footer></blockquote>'
}
function EntryQuotes($e) {
  $ql = $QBY[$e.slug]; if (-not $ql) { return '' }
  $qa = $ql.ToArray(); $qn = $qa.Count; $qh = ''
  for ($qi = 0; $qi -lt [Math]::Min(3, $qn); $qi++) { $qh += QuoteHtml $qa[$qi] }
  if ($qn -gt 3) { $qm = ''; for ($qi = 3; $qi -lt $qn; $qi++) { $qm += QuoteHtml $qa[$qi] }; $qh += '<details class="enc-q-more"><summary>' + ($qn - 3) + ' more</summary>' + $qm + '</details>' }
  return '<section class="enc-words" id="in-their-words"><h2 class="enc-section-title">In their words</h2>' + $qh + '<p class="enc-article-foot"><a class="enc-random-link" href="/encyclopedia/quotations">Quotations from ' + $QBY.Count + ' people &rarr;</a></p>' + "</section>`n"
}
# labels the two rules above do not give (12 Nov 2026): scripts/tools/entry-labels.js reads each entry's first sentence
# more widely (a place's country, a list of three, a phrase cut before a preposition, a conflict told with a verb)
foreach ($elL in (& $emExe "$PSScriptRoot\tools\entry-labels.js")) { Say $elL }
if ($LASTEXITCODE) { throw 'scripts/tools/entry-labels.js failed' }
$ELAB2 = @{}; foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\entry-labels.tsv", $U8)) { if ($l -and $l[0] -ne '#') { $i = $l.IndexOf("`t"); if ($i -gt 0) { $ELAB2[$l.Substring(0, $i)] = $l.Substring($i + 1) } } }
# entries told in more detail (scripts/entry-more.json, gathered by scripts/entries/check-more.js --write): slug ->
# [[heading, [paragraphs]]], shown under the description
# the works behind an entry's Wikipedia article (scripts/entry-sources.json, written by scripts/tools/entry-sources.js):
# slug -> {t article, d day read, k b listed | c cited, w works}; such an entry shows "Sources" where the others show
# the one line "Read further"
$ESRC = @{}; if (Test-Path "$Repo\scripts\entry-sources.json") { $esJ = ReadJson "$Repo\scripts\entry-sources.json"; foreach ($esK in $esJ.Keys) { $ESRC[[string]$esK] = $esJ[$esK] } }
$EMORE = @{}; if (Test-Path "$Repo\scripts\entry-more.json") { $emJ = ReadJson "$Repo\scripts\entry-more.json"; foreach ($emK in $emJ.Keys) { $EMORE[[string]$emK] = $emJ[$emK] } }
# since 16 Nov 2026 (every entry, in waves) they are kept as scripts/entry-more/<first character>.json (more-store.js)
if (Test-Path "$Repo\scripts\entry-more") { foreach ($emF in (Get-ChildItem "$Repo\scripts\entry-more" -Filter *.json | Sort-Object Name)) { $emJ = ReadJson $emF.FullName; foreach ($emK in $emJ.Keys) { $EMORE[[string]$emK] = $emJ[$emK] } } }
Say "entries told in more detail: $($EMORE.Count)"
# state pages told in more detail (12 Dec 2026; scripts/state-more/<first character>.json, written by scripts/states/more-gather.js):
# id -> {t: the Wikipedia article followed, s: [[heading, [paragraphs]]]}, shown under the state's own history
$SMORE = @{}; if (Test-Path "$Repo\scripts\state-more") { foreach ($smF in (Get-ChildItem "$Repo\scripts\state-more" -Filter *.json | Sort-Object Name)) { $smJ = ReadJson $smF.FullName; foreach ($smK in $smJ.Keys) { $SMORE[[string]$smK] = $smJ[$smK] } } }
Say "state pages told in more detail: $($SMORE.Count)"
# These texts name many people and places the encyclopedia does not have, so a name inside a longer name would link a
# namesake ("Ali [Adil Shah] II" an 18th-century shah, "[Rumi] Darwaza" the poet, "Free [Democratic Party] of
# Switzerland" the American party, "[Alexander I] of Macedon" the tsar: about one link in twenty, 12 Nov 2026). A link
# is taken off when a capitalised word follows it directly, when one stands directly before it that is neither the
# first word of its sentence nor a title, or when "of X" follows and the entry is "<the same name> of Y".
$MOREANCH = New-Object Text.RegularExpressions.Regex('<a class="enc-link" href="/encyclopedia/([^"]+)">([^<]*)</a>')
$MORETAG = New-Object Text.RegularExpressions.Regex('<[^>]+>')
$MORETITLE = '^(?:King|Queen|Emperor|Empress|Sultan|Sultana|Prince|Princess|President|Pope|Saint|St\.?|General|Lord|Lady|Duke|Duchess|Count|Countess|Caliph|Shah|Tsar|Tsarina|Governor|Bishop|Archbishop|Captain|Colonel|Admiral|Raja|Maharaja|Nawab|Imam|Sheikh|Chief|Chancellor|Minister|Marshal|Viceroy|Pharaoh|Khan|Emir|Consul|Senator|Cardinal|Abbot|Rabbi|Guru|Peshwa|Rani|Begum|Sir|Dr\.?|Professor)$'
$MOREQ = @([string][char]0x201C, [string][char]0x201D, [string][char]0x2019)   # curly quotes, by number: PowerShell reads them as quote marks in a script
# also off: a person linked by a form that is not the entry's own name whose years lie more than 50 from the host
# entry's ("Otto I" on the Ottonian dynasty linked a 12th-century duke of Bavaria), and the pairs of
# scripts/entry-more-nolink.tsv (host entry TAB the entry never linked from its longer text TAB why; "entry=Link text"
# takes off only the links with that text, where another link to the same entry in the text is right)
$MORENO = @{}; if (Test-Path "$Repo\scripts\entry-more-nolink.tsv") { foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\entry-more-nolink.tsv", $U8)) { if ($l -and $l[0] -ne '#') { $c = $l.Split("`t"); if ($c.Count -ge 2) { $MORENO[$c[0] + '|' + $c[1]] = 1 } } } }
function MoreUnlink([string]$html, [string]$hostSlug) {
  $ms = $MOREANCH.Matches($html); if ($ms.Count -eq 0) { return $html }
  $hostSp = $EYRS[$hostSlug]
  $sbU = New-Object Text.StringBuilder; $pos = 0
  foreach ($m in $ms) {
    $bef = $MORETAG.Replace($html.Substring(0, $m.Index), ''); $aft = $MORETAG.Replace($html.Substring($m.Index + $m.Length), '')
    $txt = $m.Groups[2].Value; $off = $false; $tgt = $m.Groups[1].Value
    if ($MORENO.ContainsKey($hostSlug + '|' + $tgt) -or $MORENO.ContainsKey($hostSlug + '|' + $tgt + '=' + [Net.WebUtility]::HtmlDecode($txt))) { $off = $true }
    if (-not $off -and $hostSp -and $BY[$tgt] -and $BY[$tgt].type -eq 'person' -and $EYRS[$tgt] -and ([Net.WebUtility]::HtmlDecode($txt) -ne [string]$BY[$tgt].name)) {
      if ($EYRS[$tgt][0] - $hostSp[1] -gt 50 -or $hostSp[0] - $EYRS[$tgt][1] -gt 50) { $off = $true }
    }
    if (-not $off -and $aft -cmatch '^[ -]\p{Lu}') { $off = $true }
    if (-not $off) {
      $w = [regex]::Match($bef, ('(^|.*[\s(' + $MOREQ[0] + '"])(\p{Lu}[\p{L}''' + $MOREQ[2] + '.-]*)\s$'), 'Singleline')
      if ($w.Success) {
        $word = $w.Groups[2].Value; $lead = $w.Groups[1].Value.TrimEnd()
        $first = ($lead.Length -eq 0) -or ($lead -match ('[.!?:;]["' + $MOREQ[1] + $MOREQ[2] + ')]?$')) -or ($lead -match ('[(' + $MOREQ[0] + '"]$'))
        if ($word -cmatch '^\p{Lu}\.$') { $off = $true }
        elseif (-not $first -and $word -cnotmatch $MORETITLE) { $off = $true }
      }
    }
    if (-not $off) {
      $ofm = [regex]::Match($aft, ('^ of (\p{Lu}[\p{L}''' + $MOREQ[2] + '-]+)')); $tn = $BY[$m.Groups[1].Value]
      if ($ofm.Success -and $tn) { $tm = [regex]::Match([string]$tn.name, '^' + [regex]::Escape([Net.WebUtility]::HtmlDecode($txt)) + ' of (.+)$'); if ($tm.Success -and -not $tm.Groups[1].Value.StartsWith($ofm.Groups[1].Value)) { $off = $true } }
    }
    [void]$sbU.Append($html.Substring($pos, $m.Index - $pos)); [void]$sbU.Append($(if ($off) { $txt } else { $m.Value })); $pos = $m.Index + $m.Length
  }
  [void]$sbU.Append($html.Substring($pos)); $sbU.ToString()
}
function WdLabel([string]$key) {
  $wl = $WDDESC[$key]; if (-not $wl) { return $null }
  $wl = $wl -creplace '\bBC\b', 'BCE'   # Wikidata's descriptions say BC; the site says BCE
  return $wl.Substring(0, 1).ToUpperInvariant() + $wl.Substring(1)
}
function WordsIn([string]$html) { ([regex]::Matches(([regex]::Replace($html, '<[^>]+>', ' ')), '[A-Za-z][^\s]*')).Count }
$nThin = 0; $ETSEEN = @{}
foreach ($e in $ENT) {
  $path = '/encyclopedia/' + $e.slug; $url = $SITE + $path
  if ($SkipEntries) {
    $ef = Join-Path $Repo ('encyclopedia\' + $e.slug); $WROTE[$ef.ToLowerInvariant()] = 1; $SMNEW[$path] = if ($SM.ContainsKey($path)) { $SM[$path] } else { @('', $TODAY) }
    if ((Test-Path $ef) -and [IO.File]::ReadAllText($ef).Contains('content="noindex')) { $NOIDX[$path] = 1 }   # a kept thin entry stays out of the sitemap
    continue
  }
  $ctx = EncYears $e.dates
  $descHtml = $DESCH[$e.slug]
  $nLinks += ([regex]::Matches($descHtml, 'class="enc-link"')).Count
  $crumb = Crumbs @(@('Home', '/'), @('Encyclopedia', '/encyclopedia/'), @((LetterLabel $e.L), $PAGEOF[$e.slug]), @($e.name, $null))
  $invNd = $INVN[$e.slug]
  $kicker = if ($e.conflict) { '<a href="/encyclopedia/conflicts/' + (CenturySlug (Century $e.year)) + '">Conflicts &amp; Resolutions</a> · ' + (Hx (TagLabel $e)) }
            elseif ($invNd) { '<a href="/inventions?focus=' + $e.slug + '">Inventions &amp; Discoveries</a> · ' + (Hx $INVCATS[$invNd.cat]) }
            elseif ($e.type -eq 'term') { '<a href="/encyclopedia/glossary#' + $e.slug + '">Glossary</a> · Term' + $(if ($e.sub) { ' · ' + (Hx $e.sub) } else { '' }) }
            else { (Hx $SING[$e.type]) + $(if ($e.sub -and $e.sub -ne 'other' -and $e.type -ne 'polity' -and $e.type -ne 'factor') { ' · ' + (Hx $e.sub) } else { '' }) }
  $meta = @(); if ($e.dates) { $meta += '<span class="dates">' + [EpochBuild.W]::LinkYears($e.dates, $YEARSET) + '</span>' }
  $ec = $ENTCENT[$e.slug]; if ($ec -and $CENTSET.ContainsKey($ec)) { $meta += CentLink $ec }
  # an entry dated to one day ("14 October 1066", "17 March") links that day's page in Today in History (there is none for 29 February)
  if ($e.dates -match '^(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December)(?: \d{1,4}(?: BCE)?)?$' -and -not ($Matches[2] -eq 'February' -and $Matches[1] -eq '29') -and [int]$Matches[1] -ge 1 -and [int]$Matches[1] -le 31) { $meta += '<a href="/today-in-history/' + $Matches[2].ToLowerInvariant() + '-' + [int]$Matches[1] + '">On this day: ' + [int]$Matches[1] + ' ' + $Matches[2] + '</a>' }
  if ($e.aka.Count) { $meta += 'Also known as ' + (($e.aka | ForEach-Object { Hx ([string]$_) }) -join ', ') }
  if ($e.war -and $BY.ContainsKey($e.war)) { $meta += 'Part of the <a class="enc-link" href="/encyclopedia/' + $e.war + '">' + (Hx $BY[$e.war].name) + '</a>' }
  if (($e.tags -contains 'war' -and $e.dates) -or ($e.war -and $BY.ContainsKey($e.war))) { $meta += '<a href="/encyclopedia/wars">All wars</a>' }
  if ($WORLDOF.ContainsKey($e.slug) -and $WORLDOF[$e.slug].Count) { $meta += 'In ' + (($WORLDOF[$e.slug] | ForEach-Object { '<a href="/worlds/' + $_ + '">' + (Hx ($WORLDT[$_] -replace '^The ', 'the ')) + '</a>' }) -join ' and ') }
  if ($HOUSEOF.ContainsKey($e.slug)) { $meta += 'Of the ' + (($HOUSEOF[$e.slug] | ForEach-Object { '<a class="enc-link" href="/encyclopedia/' + $_ + '">' + (Hx $BY[$_].name) + '</a>' }) -join ' and the ') }
  $fig = ''; $imgLd = $null; $sz = $null
  if ($e.img) {
    $sz = ImgSize $e.img; $artist = if ($e.cr) { [string]$e.cr['artist'] } else { '' }; $lic = if ($e.cr) { [string]$e.cr['licence'] } else { '' }; $src = if ($e.cr) { [string]$e.cr['source'] } else { '' }
    $cap = (@($(if ($artist) { Hx $artist }), $(if ($lic) { Hx $lic })) | Where-Object { $_ }) -join ' · '
    $dim = if ($sz) { ' width="' + $sz[0] + '" height="' + $sz[1] + '"' } else { ' width="320"' }
    $fig = '<figure class="enc-fig"><img src="' + $e.img + '" alt="' + (Hx $e.name) + '"' + $dim + ' fetchpriority="high"></figure>'   # its credit is on /credits/ (6 Dec 2026)
    $imgLd = ImageLd $e.img $(if ($sz) { $sz[0] }) $(if ($sz) { $sz[1] }) $artist $lic $src
  }
  $body = New-Object Text.StringBuilder(6000)
  [void]$body.Append('<main id="main" class="enc-page ref-page">' + "`n" + '<div class="enc-wrap">' + "`n" + $crumb[0] + "`n" + '<article class="enc-article">' + "`n")
  # the subject's main page (12 Dec 2026): Google ranked the entry above the fuller profile, which the entry named only in
  # a line at its foot; now a box under the title names it (the profile's emblem, or the state page)
  $ownSt = if ($ESP) { $ESP[$e.slug] } else { $null }; $mainBox = ''
  if ($ownSt -and $NODE.ContainsKey([string]$ownSt)) { $mainBox = '<a class="enc-main" href="' + (StateUrl $NODE[[string]$ownSt]) + '"><span class="enc-main-t"><b>State page</b><i>Its history, rulers, lineage and connections &rarr;</i></span></a>' }
  elseif ($SELFP.ContainsKey($e.slug) -and ($INVPROF.ContainsKey($SELFP[$e.slug]) -or $PROFURL[$SELFP[$e.slug]] -eq '/god/')) {
    $mbN = $SELFP[$e.slug]; $mbGod = $PROFURL[$mbN] -eq '/god/'
    # a god's emblem is the letter monogram of its initial (generator.html mythLetter)
    $mbFile = if ($mbGod) { $mbL = [regex]::Match($mbN.Normalize([Text.NormalizationForm]::FormD), '[A-Za-z]'); '_letter-' + $(if ($mbL.Success) { $mbL.Value.ToUpper() } else { 'A' }) } else { $mbN }
    $mbLogo = if ([IO.File]::Exists("$Repo\logos\thumbs\$mbFile.png")) { '<img src="/logos/thumbs/' + [Uri]::EscapeDataString($mbFile) + '.png" alt="" width="44" height="44">' } else { '' }
    $mainBox = '<a class="enc-main" href="' + (ProfUrl $mbN) + '">' + $mbLogo + '<span class="enc-main-t"><b>' + (Hx $mbN) + $(if ($mbGod) { ': the full page</b><i>Family, stories, worship and its relation tree &rarr;</i>' } else { ': the full profile</b><i>Its whole story, key events and timeline &rarr;</i>' }) + '</span></a>' }
  [void]$body.Append('<header><p class="enc-kicker">' + $kicker + '</p><h1 class="enc-title">' + (Hx $e.name) + '</h1>' + $(if ($meta.Count) { '<p class="enc-meta">' + ($meta -join ' · ') + '</p>' } else { '' }) + $mainBox + "</header>`n")
  [void]$body.Append('<div class="enc-body"><p class="enc-desc">' + $descHtml + '</p>' + $fig + "</div>`n")
  if ($EMORE.ContainsKey([string]$e.slug)) {   # the entry told in more detail (scripts/entry-more.json), gold-linked like the description
    $emH = New-Object Text.StringBuilder
    $script:OWNTWOALL = $true   # in the longer text MoreUnlink would take "[Mexico] City" off again and the later mentions would stay plain
    foreach ($emS in $EMORE[[string]$e.slug]) {
      [void]$emH.Append('<h2 class="enc-more-h">' + (Hx ([string]$emS[0])) + '</h2>')
      foreach ($emP in $emS[1]) { [void]$emH.Append('<p>' + (MoreUnlink (LinkDesc ([string]$emP) $e.slug (EncYears $e.dates)) ([string]$e.slug)) + '</p>') }
    }
    $script:OWNTWOALL = $false
    $emW = $EWD[[string]$e.slug]
    if ($emW) { [void]$emH.Append('<p class="enc-more-src">This account follows the Wikipedia article “' + (Hx $emW[0]) + '” (CC BY-SA 4.0), linked under Read further below.</p>') }
    [void]$body.Append('<section class="enc-more">' + $emH.ToString() + "</section>`n")
  }
  $eQuotes = $EMQ[$e.slug]
  if ($eQuotes) { [void]$body.Append('<section class="enc-quotes"><h2 class="enc-section-title">Across the Institute</h2><ul>' + $eQuotes + "</ul></section>`n") }
  if ($HOUSE.ContainsKey($e.slug)) {   # the house's people, on one scale of years
    $hRows = @($HOUSE[$e.slug] | ForEach-Object { [pscustomobject]@{ e = $BY[$_]; sp = $EYRS[$_]; k = (SpanKind $BY[$_].dates) } })
    [void]$body.Append('<section class="enc-house"><h2 class="enc-section-title">Rulers and members</h2>' + (LifeChart $hRows ($hRows.Count.ToString() + ' people of the encyclopedia whose Wikidata record names this house as their family. Bright bars are lifespans; pale bars reigns or years of activity.')) + $(if ($FAMTREE.ContainsKey($e.slug)) { '<h3 class="ft-h" id="family-tree">Family tree</h3><div class="ft-wrap" tabindex="0">' + $FAMTREE[$e.slug][1] + '</div><p class="ft-note">' + $FAMTREE[$e.slug][0] + ' people joined by the parents, spouses and children their Wikidata records name, the generations from left to right. A gold frame marks a member of the house; a short bar joins a husband or wife. It shows the people the encyclopedia holds, not the whole family.</p>' } else { '' }) + '<p class="enc-article-foot"><a class="enc-random-link" href="/encyclopedia/dynasties">All ruling houses &rarr;</a></p>' + "</section>`n")
  }
  [void]$body.Append((EntryLocator $e))
  if ($e.type -eq 'person') { [void]$body.Append((PersonPlaces $e)); [void]$body.Append((PersonFamily $e)) }
  [void]$body.Append((EntryJourney $e))
  [void]$body.Append((EntryMyths $e))
  [void]$body.Append((EntryQuotes $e))
  $thin = ((WordsIn $e.desc) + $(if ($eQuotes) { WordsIn ([regex]::Replace($eQuotes, '<a [^>]*>.*?</a>', ' ')) } else { 0 })) -lt $THINW
  if ($thin) { $nThin++ }
  if ($invNd) {   # its place on the inventions tree: when, where, who, and the inventions before and after it
    $invCr = InvCredits $invNd
    [void]$body.Append('<section class="inv-entry"><h2 class="enc-section-title">On the inventions tree</h2><dl class="inv-entry-facts"><div><dt>First known</dt><dd>' + (Hx $invNd.date) + '</dd></div>' +
      $(if ($invNd.place) { '<div><dt>Where</dt><dd>' + (Hx $invNd.place) + '</dd></div>' } else { '' }) + $(if ($invCr) { '<div><dt>Credited to</dt><dd>' + $invCr + '</dd></div>' } else { '' }) + '</dl>' +
      $(if ($invNd.also.Count) { '<p class="inv-entry-note"><span class="inv-k">Also arose independently</span>' + (($invNd.also | ForEach-Object { (Hx $_[0]) + $(if ($_[1]) { ' (' + (Hx $_[1]) + ')' } else { '' }) }) -join '; ') + '</p>' } else { '' }) +
      $(if ($invNd.contested) { '<p class="inv-entry-note"><span class="inv-k">Note</span>' + (Hx $invNd.contested) + '</p>' } else { '' }) +
      $(if ($invNd.built.Count) { '<div class="inv-entry-rel"><span class="inv-k">Built on</span>' + (($invNd.built | Sort-Object { $INVN[$_].y } | ForEach-Object { InvChip $_ }) -join '') + '</div>' } else { '' }) +
      $(if ($invNd.led.Count) { '<div class="inv-entry-rel"><span class="inv-k">Led to</span>' + (($invNd.led | Sort-Object { $INVN[$_].y } | ForEach-Object { InvChip $_ }) -join '') + '</div>' } else { '' }) +
      '<p class="enc-article-foot"><a class="enc-random-link" href="/inventions?focus=' + $e.slug + '">See it on the inventions tree &rarr;</a></p></section>' + "`n")
  }
  if ($e.emp.Count) {
    [void]$body.Append('<section><h2 class="enc-section-title">Mentioned in ' + $e.emp.Count + ' profile' + $(if ($e.emp.Count -eq 1) { '' } else { 's' }) + '</h2><div class="enc-mentions">')
    foreach ($m in $e.emp) { $ps = [string]$m['slug']; if (-not $ps) { $ps = [EpochBuild.W]::ToSlug([string]$m['name']) }; [void]$body.Append('<a href="' + $(if ($PROFURL.ContainsKey([string]$m['name'])) { $PROFURL[[string]$m['name']] } else { '/empire/' }) + $ps + '">' + (Hx ([string]$m['name'])) + '<span class="secs">' + (Hx ((@($m['sections']) | ForEach-Object { if ($SEC.ContainsKey([string]$_)) { $SEC[[string]$_] } else { [string]$_ } }) -join ', ')) + '</span></a>') }
    [void]$body.Append("</div></section>`n")
  }
  if ($KIDS.ContainsKey($e.slug)) {
    $warKids = @($KIDS[$e.slug] | Sort-Object @{ e = { if ($_.year -eq [int]::MinValue) { 1 } else { 0 } } }, @{ e = { $_.year } }, @{ e = { $_.i } })
    [void]$body.Append('<section><h2 class="enc-section-title">Battles and settlements</h2><ul class="enc-seealso">')
    foreach ($o in $warKids) { [void]$body.Append('<li><a href="/encyclopedia/' + $o.slug + '">' + $(if ($o.img) { '<img src="' + (ThumbOf $o.img) + '" alt="" loading="lazy" width="44" height="44">' } else { (PhSpan $o) }) + '<span><span class="nm">' + (Hx $o.name) + '</span><span class="tp">' + (Hx ((TagLabel $o) + $(if ($o.dates) { ' · ' + $o.dates } else { '' }))) + '</span></span></a></li>') }
    [void]$body.Append("</ul></section>`n")
  }
  $own = if ($ESP) { $ESP[$e.slug] } else { $null }   # (the subject's main page is named under the title: $mainBox)
  $stm = if ($ESM) { $ESM[$e.slug] } else { $null }
  if ($stm) {
    $tot = [int]$stm[0]; $shown = @($stm[1])
    [void]$body.Append('<section><h2 class="enc-section-title">Mentioned in ' + $tot + ' state histor' + $(if ($tot -eq 1) { 'y' } else { 'ies' }) + '</h2><div class="enc-mentions">')
    foreach ($s in $shown) { $id = [string]$s[0]; $href = if ($NODE.ContainsKey($id)) { StateUrl $NODE[$id] } else { '/state/' + $id }; [void]$body.Append('<a href="' + $href + '">' + (Hx ([string]$s[1])) + '</a>') }
    if ($tot -gt $shown.Count) { [void]$body.Append('<span class="secs">and ' + ($tot - $shown.Count) + ' more</span>') }
    [void]$body.Append("</div></section>`n")
  }
  if ($SPBY.ContainsKey($e.slug)) {
    [void]$body.Append('<section><h2 class="enc-section-title">Great speeches</h2><div class="enc-mentions">')
    foreach ($spx in $SPBY[$e.slug]) { [void]$body.Append('<a href="/speeches/' + $spx['slug'] + '">' + (Hx ([string]$spx['title'])) + '<span class="secs">' + (Hx ([string]$spx['display'])) + '</span></a>') }
    [void]$body.Append("</div></section>`n")
  }
  if ($SONGBY.ContainsKey($e.slug)) {
    [void]$body.Append('<section><h2 class="enc-section-title">Songs in history</h2><div class="enc-mentions">')
    foreach ($sg in $SONGBY[$e.slug]) { [void]$body.Append('<a href="/songs/' + $sg['slug'] + '">' + (Hx ([string]$sg['title'])) + '<span class="secs">' + (Hx (SongYear $sg)) + '</span></a>') }
    [void]$body.Append("</div></section>`n")
  }
  # "Meanwhile in the world": the great powers of other regions in the entry's year (meanwhile.js fills it as it nears the screen)
  if ($EAT.ContainsKey($e.slug)) { [void]$body.Append('<section class="meanwhile" data-y="' + $EAT[$e.slug] + '" aria-label="Meanwhile in the world"></section>' + "`n") }
  $related = @($SEE[$e.i]); if (-not $related.Count) { $related = @($SEE2[$e.i]) }; if (-not $related.Count) { $related = @(LinkedNear $e) }
  if ($related.Count) {
    [void]$body.Append('<section><h2 class="enc-section-title">See also</h2><ul class="enc-seealso">')
    foreach ($ix in $related) { $o = $ENT[$ix]; [void]$body.Append('<li><a href="/encyclopedia/' + $o.slug + '">' + $(if ($o.img) { '<img src="' + (ThumbOf $o.img) + '" alt="" loading="lazy" width="44" height="44">' } else { (PhSpan $o) }) + '<span><span class="nm">' + (Hx $o.name) + '</span><span class="tp">' + (Hx $(if ($o.conflict) { TagLabel $o } else { $SING[$o.type] })) + '</span></span></a></li>') }
    [void]$body.Append("</ul></section>`n")
  }
  $pv = if ($e.i -gt 0) { $ENT[$e.i - 1] } else { $null }; $nx = if ($e.i -lt $NENT - 1) { $ENT[$e.i + 1] } else { $null }
  [void]$body.Append('<nav class="ref-prevnext" aria-label="Neighbouring entries">' + $(if ($pv) { '<a class="prev" rel="prev" href="/encyclopedia/' + $pv.slug + '"><span class="lbl">&larr; Previous entry</span><span class="nm">' + (Hx $pv.name) + '</span></a>' } else { '' }) +
    $(if ($nx) { '<a class="next" rel="next" href="/encyclopedia/' + $nx.slug + '"><span class="lbl">Next entry &rarr;</span><span class="nm">' + (Hx $nx.name) + '</span></a>' } else { '' }) + "</nav>`n")
  # Read further: the entry's Wikipedia article and Wikidata item (sameAs in the JSON-LD); where Wikipedia sends the name to
  # a section of a broader article or to a broader one (a battle to its campaign), only the article, and no sameAs
  $wdx = $EWD[$e.slug]; $wdSame = $null; $esX = $null
  if ($wdx) {
    $wpu = (WpUrl $wdx[0]) + $(if ($wdx[3]) { '#' + [Uri]::EscapeDataString($wdx[3].Replace(' ', '_')) } else { '' })
    if ($wdx[2] -eq 'same') { $wdSame = @($wpu, ('https://www.wikidata.org/wiki/' + $wdx[1])) }
    $esX = if ($wdSame) { $ESRC[[string]$e.slug] } else { $null }
    if ($esX) {
      # Sources (the growth plan's C1): the article the entry is written from and the works that article names
      $esW = @($esX['w'] | Where-Object { $_ }); $esDay = ([datetime]::ParseExact([string]$esX['d'], 'yyyy-MM-dd', $INV)).ToString('d MMMM yyyy', $INV)
      [void]$body.Append('<section class="enc-src" id="sources" aria-labelledby="enc-src-t"><h2 class="ref-sec-title" id="enc-src-t">Sources</h2>' +
        '<p>This entry is written from the Wikipedia article <a href="' + (Hx $wpu) + '" rel="noopener">' + (Hx $wdx[0]) + '</a> (<a href="' + $wdSame[1] + '" rel="noopener">Wikidata ' + $wdx[1] + '</a>).' +
        $(if ($esW.Count) { ' ' + $(if ($esX['k'] -eq 'b') { 'That article lists these works' } else { 'That article cites these works' }) + ' (as of ' + $esDay + '):</p><ul class="enc-src-list">' + (($esW | ForEach-Object { '<li>' + (Hx ([string]$_)) + '</li>' }) -join '') + '</ul>' } else { '</p>' }) +
        '<p class="enc-src-m"><a href="/method">How entries are written and checked</a> · <a href="/corrections">Corrections</a></p></section>' + "`n")
    } else {
    [void]$body.Append('<p class="enc-further"><span class="lbl">Read further</span> <a href="' + (Hx $wpu) + '" rel="noopener">' + (Hx $wdx[0]) + ' on Wikipedia</a>' +
      $(if ($wdSame) { ' <a href="' + $wdSame[1] + '" rel="noopener">Wikidata ' + $wdx[1] + '</a>' } else { '' }) + '</p>' + "`n")
    }
  }
  [void]$body.Append((CiteBox $e.name $url 'The Epoch Institute Encyclopedia') + "`n")
  [void]$body.Append('<p class="ref-updated"><span>Last reviewed ' + $Reviewed + '</span><a class="enc-random-link" href="/encyclopedia/" data-random="entry">Random entry &#8635;</a></p>' + "`n</article>`n</div>`n</main>`n")
  $kind = KindOf $e; $desc = [EpochBuild.W]::Summary($(if ($e.desc) { $e.desc } else { "$($e.name): an entry in The Epoch Institute Encyclopedia." }), 155)
  # a song's entry and its page in Songs in History start from the same story: the entry's description says what it is first
  if ($e.sub -eq 'song' -and $e.desc) { $desc = [EpochBuild.W]::Summary("$($e.name)" + $(if ($e.dates) { " ($(([string]$e.dates) -replace '\s*[;(].*$', ''))" } else { '' }) + ', a song: ' + $e.desc, 155) }
  $tDates = if ($e.dates -and $e.dates.Length -le 16 -and $e.dates -match '^[\dc.r\s–\-BCEAD]+$' -and ($e.name.Length + $e.dates.Length) -le 48) { $e.dates } else { '' }
  $eArt = ArticleLd $e.name $desc $path $ABOUT[$kind] $e.name $e.aka $imgLd $wdSame
  if ($esX) { $eArt = $eArt.Substring(0, $eArt.Length - 1) + ',"citation":[' + ((@($wpu) + @($esX['w'] | Where-Object { $_ }) | ForEach-Object { Js ([string]$_) }) -join ',') + ']}' }
  $ld = $crumb[1] + ',' + $eArt
  $eNY = NameYears $e.name $tDates; $eLab = EntryLabel ([string]$e.desc)
  if (-not $eLab -or ($eNY + ": " + $eLab).Length -gt 70) { $eLab = WdLabel ('e:' + $e.slug) }
  if (-not $eLab -or ($eNY + ": " + $eLab).Length -gt 70) { $eLab = $ELAB2[[string]$e.slug] }
  if ($eLab) { $eLab = ($eLab -replace '\s*\([^)]*$', '') -replace '[\s;,:]+$', '' }   # a label cut inside a bracket, or ending in the source's own semicolon (title-audit.js)
  $eTitle = if ($eLab -and ($eNY + ": " + $eLab).Length -le 70) { "${eNY}: $eLab — The Epoch Institute" } else { "$eNY — Encyclopedia — The Epoch Institute" }
  # two entries of one name and one label (a myth figure and its namesake: "Monad", "Ogdoad"; 30 Dec 2026): the later one
  # says in brackets what its address says ("monad-philosophy": "Monad (philosophy)"), else its type
  if ($ETSEEN.ContainsKey($eTitle)) {
    $etO = [string]$ETSEEN[$eTitle]; $etQ = if (([string]$e.slug).StartsWith($etO + '-')) { ([string]$e.slug).Substring($etO.Length + 1) -replace '-', ' ' } else { [string]$e.type }
    if ($etQ) { $eNY = "$eNY ($etQ)"; $eTitle = if ($eLab -and ($eNY + ": " + $eLab).Length -le 70) { "${eNY}: $eLab — The Epoch Institute" } else { "$eNY — Encyclopedia — The Epoch Institute" } }
  }
  $ETSEEN[$eTitle] = [string]$e.slug
  Emit $path (Page @{ title = $eTitle; desc = $desc; path = $path; type = 'article'; img = $e.img; imgW = $(if ($sz) { $sz[0] }); imgH = $(if ($sz) { $sz[1] }); ld = $ld; nav = 'encyclopedia'; noindex = $thin; body = $body.ToString() })
  if (($e.i % 2000) -eq 1999) { Say "  $($e.i + 1) entries" }
}
Say "entry pages: $NENT, gold links in descriptions: $nLinks, under $THINW words (noindex): $nThin"

# A-Z browse pages
$LETTERBAR = '<nav class="ref-letters" aria-label="Letters">' + (($LETTERS | ForEach-Object { if ($byLetter[$_].Count) { '<a href="/encyclopedia/browse/' + $_ + '">' + (LetterLabel $_) + '</a>' } else { '<span>' + (LetterLabel $_) + '</span>' } }) -join '') + '</nav>'
$nBrowse = 0
foreach ($L in $LETTERS) {
  $lst = $byLetter[$L]; if (-not $lst.Count) { continue }; $tot = [Math]::Ceiling($lst.Count / $PER)
  for ($pg = 1; $pg -le $tot; $pg++) {
    $path = '/encyclopedia/browse/' + $L + $(if ($pg -gt 1) { "-$pg" } else { '' }); $slice = @($lst | Select-Object -Skip (($pg - 1) * $PER) -First $PER)
    $lbl = LetterLabel $L; $range = $slice[0].name + ' – ' + $slice[-1].name
    $crumb = Crumbs @(@('Home', '/'), @('Encyclopedia', '/encyclopedia/'), @($lbl + $(if ($tot -gt 1) { " (page $pg of $tot)" } else { '' }), $null))
    $sb = New-Object Text.StringBuilder(40000)
    [void]$sb.Append('<main id="main" class="enc-page ref-page">' + "`n<div class=`"enc-wrap`">`n" + $crumb[0] + "`n")
    [void]$sb.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Encyclopedia: ' + $lbl + '</h1><p class="ref-lede">' + $lst.Count.ToString('N0') + ' entries under ' + $lbl + $(if ($tot -gt 1) { " · page $pg of $tot" } else { '' }) + ': ' + (Hx $range) + "</p></header>`n")
    [void]$sb.Append(($LETTERBAR.Replace('href="/encyclopedia/browse/' + $L + '">', 'href="/encyclopedia/browse/' + $L + '" aria-current="page">')) + "`n<ul class=`"enc-list`">")
    foreach ($o in $slice) {
      [void]$sb.Append('<li class="enc-item' + $(if ($o.img) { ' has-img' } else { '' }) + '"><a href="/encyclopedia/' + $o.slug + '">' + $(if ($o.img) { '<img class="enc-thumb" src="' + (ThumbOf $o.img) + '" alt="" loading="lazy" width="56" height="56">' } else { '' }) +
        '<span class="enc-name">' + (Hx $o.name) + '</span><span class="enc-type">' + (Hx (TypeLine $o)) + '</span>' + $(if ($o.desc) { '<span class="enc-snip">' + (Hx ([EpochBuild.W]::FirstSentence($o.desc, 170))) + '</span>' } else { '' }) + '</a></li>')
    }
    [void]$sb.Append("</ul>`n" + (Pager ('/encyclopedia/browse/' + $L) $pg $tot) + "`n</div>`n</main>`n")
    $title = "Encyclopedia Index: $lbl" + $(if ($tot -gt 1) { ", Page $pg of $tot" } else { '' }) + ' — The Epoch Institute'
    $desc = [EpochBuild.W]::Summary("Encyclopedia entries $range" + ': people, places, events, states and ideas from The Epoch Institute''s profiles of states and empires.', 155)
    Emit $path (Page @{ title = $title; desc = $desc; path = $path; type = 'website'; ld = ($crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"url":' + (Js ($SITE + $path)) + ',"isPartOf":{"@type":"WebSite","name":"The Epoch Institute","url":"' + $SITE + '/"}}'); nav = 'encyclopedia'; body = $sb.ToString() })
    $nBrowse++
  }
}
# Conflicts & Resolutions by century
$CENTBAR = '<nav class="ref-letters ref-centuries" aria-label="Centuries">' + (($CENTORDER | ForEach-Object { '<a href="/encyclopedia/conflicts/' + (CenturySlug $_) + '">' + (Hx ($_ -replace ' century', ' c.')) + '</a>' }) -join '') + '</nav>'
foreach ($c in $CENTORDER) {
  $path = '/encyclopedia/conflicts/' + (CenturySlug $c); $lst = $CENT[$c]
  $crumb = Crumbs @(@('Home', '/'), @('Encyclopedia', '/encyclopedia/'), @('Conflicts & Resolutions', $null), @($(if ($c -eq 'Undated') { 'Undated' } else { $c.Substring(0, 1).ToUpperInvariant() + $c.Substring(1) }), $null))
  $heading = if ($c -eq 'Undated') { 'Undated conflicts and resolutions' } else { 'Conflicts and resolutions of the ' + $c }
  $sb = New-Object Text.StringBuilder(20000)
  [void]$sb.Append('<main id="main" class="enc-page ref-page">' + "`n<div class=`"enc-wrap`">`n" + $crumb[0] + "`n")
  [void]$sb.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">' + (Hx $heading) + '</h1><p class="ref-lede">' + $lst.Count + ' battles, sieges, wars, revolts, crises, treaties and peace settlements, in date order.</p></header>' + "`n" + $CENTBAR.Replace('conflicts/' + (CenturySlug $c) + '">', 'conflicts/' + (CenturySlug $c) + '" aria-current="page">') + "`n")
  foreach ($g in $TAGS) {
    $items = @($lst | Where-Object { (TagGroup $_) -eq $g[0] } | Sort-Object @{ e = { $_.year } }, @{ e = { $_.i } })
    if (-not $items.Count) { continue }
    [void]$sb.Append('<section class="ref-group"><h2>' + (Hx $g[1]) + ' <span class="n">' + $items.Count + '</span></h2><ul class="enc-list">')
    foreach ($o in $items) { [void]$sb.Append('<li class="enc-item' + $(if ($o.img) { ' has-img' } else { '' }) + '"><a href="/encyclopedia/' + $o.slug + '">' + $(if ($o.img) { '<img class="enc-thumb" src="' + (ThumbOf $o.img) + '" alt="" loading="lazy" width="56" height="56">' } else { '' }) + '<span class="enc-name">' + (Hx $o.name) + '</span><span class="enc-type">' + (Hx (TypeLine $o)) + '</span>' + $(if ($o.desc) { '<span class="enc-snip">' + (Hx ([EpochBuild.W]::FirstSentence($o.desc, 170))) + '</span>' } else { '' }) + '</a></li>') }
    [void]$sb.Append("</ul></section>`n")
  }
  [void]$sb.Append("</div>`n</main>`n")
  $title = $(if ($c -eq 'Undated') { 'Undated Battles, Wars and Treaties' } else { 'Battles, Wars and Treaties of the ' + $c.Replace(' century', ' Century') }) + ' — The Epoch Institute'
  $desc = [EpochBuild.W]::Summary("$($lst.Count) battles, sieges, wars, revolts, crises and treaties " + $(if ($c -eq 'Undated') { 'without a firm date' } else { "of the $c" }) + ' in The Epoch Institute Encyclopedia, grouped by kind and in date order.', 155)
  Emit $path (Page @{ title = $title; desc = $desc; path = $path; type = 'website'; ld = ($crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"url":' + (Js ($SITE + $path)) + '}'); nav = 'encyclopedia'; body = $sb.ToString() })
  $nBrowse++
}
Say "encyclopedia browse pages: $nBrowse"

# index data for /encyclopedia/ (search, filters, random entry)
$typeIx = @{}; for ($i = 0; $i -lt $TYPES.Count; $i++) { $typeIx[$TYPES[$i][0]] = $i }
$sbI = New-Object Text.StringBuilder(4000000)
[void]$sbI.Append("// Generated by scripts/build-pages.ps1: the encyclopedia index for /encyclopedia/ (search, filters, random entry). Do not edit.`n")
[void]$sbI.Append('var ENC_INDEX = {types:' + '[' + (($TYPES | ForEach-Object { '[' + (Js $_[0]) + ',' + (Js $_[1]) + ',' + (Js $SING[$_[0]]) + ']' }) -join ',') + '],' + "`nrows:[`n")
for ($i = 0; $i -lt $NENT; $i++) { $e = $ENT[$i]; [void]$sbI.Append('[' + (Js $e.slug) + ',' + (Js $e.name) + ',' + $typeIx[(KindOf $e)] + ',' + (Js $e.dates) + ',' + (Js ($e.tags -join ' ')) + ',' + $(if ($e.img) { 1 } else { 0 }) + ',' + (Js (($e.aka | ForEach-Object { [string]$_ }) -join ' | ')) + ']' + $(if ($i -lt $NENT - 1) { ",`n" } else { "`n" })) }
[void]$sbI.Append("]};`n"); $idxText = $sbI.ToString(); $IDXV = [EpochBuild.W]::Sha1($idxText).Substring(0, 10)
if ([EpochBuild.W]::WriteIfChanged("$Repo\encyclopedia\index-data.js", $idxText)) { $NWRITE++ }
Say ("index-data.js: {0:N0} KB, v={1}" -f ($idxText.Length / 1KB), $IDXV)
# the counts the page shows before anyone searches (its type chips), so index-data.js loads only when it is needed
$tcount = @{}; for ($i = 0; $i -lt $NENT; $i++) { $kk = KindOf $ENT[$i]; $tcount[$kk] = 1 + [int]$tcount[$kk] }
SetBlock "$Repo\encyclopedia\index" 'enc-counts' ('<script>var ENC_COUNTS = {total:' + $NENT + ',types:[' + (($TYPES | ForEach-Object { '[' + (Js $_[0]) + ',' + (Js $_[1]) + ',' + (Js $SING[$_[0]]) + ',' + [int]$tcount[$_[0]] + ']' }) -join ',') + ']};</script>')

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# State pages
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
Say 'state pages'
$EMBLEM = @{
  crown = '<path d="M22 72 V40 L36 54 L50 28 L64 54 L78 40 V72 Z"/><path d="M22 80 H78"/><circle cx="50" cy="24" r="3"/><circle cx="22" cy="36" r="2.5"/><circle cx="78" cy="36" r="2.5"/>'
  coronet = '<path d="M20 74 H80 V60 H20 Z"/><path d="M20 60 Q35 46 50 60 Q65 46 80 60"/><circle cx="20" cy="54" r="3"/><circle cx="35" cy="48" r="3"/><circle cx="50" cy="44" r="3"/><circle cx="65" cy="48" r="3"/><circle cx="80" cy="54" r="3"/>'
  mitre = '<path d="M30 82 V46 Q50 12 70 46 V82 Z"/><path d="M50 30 V82 M40 58 H60"/>'
  tower = '<path d="M24 82 V42 H32 V34 H40 V42 H46 V34 H54 V42 H60 V34 H68 V42 H76 V82 Z"/><path d="M44 82 V66 Q50 58 56 66 V82"/><path d="M34 54 H40 M60 54 H66"/>'
  dome = '<path d="M24 82 V62 Q24 40 50 34 Q76 40 76 62 V82 Z"/><path d="M50 34 V24"/><path d="M53 13 A6 6 0 1 0 53 25 A4.5 4.5 0 1 1 53 13"/><path d="M38 82 V66 Q44 58 50 66 V82"/>'
  yurt = '<path d="M18 74 V58 Q50 30 82 58 V74 Z"/><path d="M42 74 V60 H58 V74"/><path d="M30 50 L50 36 L70 50"/><path d="M50 36 V26"/>'
  tribal = '<ellipse cx="44" cy="56" rx="16" ry="24"/><path d="M44 34 V78"/><path d="M68 20 V84"/><path d="M68 20 L63 30 H73 Z"/>'
  columns = '<path d="M20 38 L50 20 L80 38 Z"/><path d="M24 42 H76 M24 80 H76"/><path d="M30 44 V78 M43 44 V78 M57 44 V78 M70 44 V78"/>'
  ship = '<path d="M20 64 H80 L70 78 H30 Z"/><path d="M50 64 V18"/><path d="M50 22 L72 56 H50"/><path d="M50 28 L32 56 H50"/>'
  shield = '<path d="M26 24 H74 V52 Q74 74 50 84 Q26 74 26 52 Z"/><path d="M50 24 V84 M26 46 H74"/>'
}
function EmblemKind($n) {
  $t = [string]$n['t']; $m = [string]$n['m']
  if ($t -match 'nomadic|khanate|khaganate|horde') { return 'yurt' }; if ($t -match 'chiefdom|tribal') { return 'tribal' }; if ($t -match 'kingdom|princely-state') { return 'crown' }
  if ($t -match 'duchy|principality|county|margraviate|electorate|landgraviate|lordship|despotate') { return 'coronet' }; if ($t -match 'bishopric|theocracy|imamate') { return 'mitre' }
  if ($t -match 'city|polis|league') { return 'tower' }; if ($t -match 'sultanate|emirate|caliphate|beylik') { return 'dome' }; if ($t -match 'republic|commune|confederation') { return 'columns' }
  if ($t -match 'colony|protectorate|mandate|territory') { return 'ship' }
  $mm = @{ nomadic = 'yurt'; tribal = 'tribal'; theocratic = 'mitre'; colonial = 'ship'; mercantile = 'tower' }; if ($mm.ContainsKey($m)) { return $mm[$m] }; return 'shield'
}
function Rich([string]$t) {   # state texts: [[e:slug|text]] encyclopedia entry, [[s:id|text]] another state or empire
  if (-not $t) { return '' }
  $sb = New-Object Text.StringBuilder; $pos = 0
  foreach ($m in [regex]::Matches($t, '\[\[([es]):([^|\]]+)\|([^\]]*)\]\]')) {
    [void]$sb.Append((Hx $t.Substring($pos, $m.Index - $pos))); $id = $m.Groups[2].Value; $tx = Hx $m.Groups[3].Value
    if ($m.Groups[1].Value -eq 'e') { if ($BY.ContainsKey($id)) { [void]$sb.Append('<a class="enc-link" href="/encyclopedia/' + $id + '">' + $tx + '</a>') } else { [void]$sb.Append($tx) } }
    elseif ($NODE.ContainsKey($id)) { [void]$sb.Append('<a class="enc-link st-link" href="' + (StateUrl $NODE[$id]) + '">' + $tx + '</a>') } else { [void]$sb.Append($tx) }
    $pos = $m.Index + $m.Length
  }
  [void]$sb.Append((Hx $t.Substring($pos))); return $sb.ToString()
}
# locator map in a state page's sidebar: the state in gold, the states it was connected with as small dots
function StateLocator($n) {
  $id = [string]$n['id']; $p0 = $STATEXY[$id]; if (-not $p0) { return '' }
  $sll = $STATELL[$id]; $slg = GlobeNear $sll[0] $sll[1]; $sgp = GXY $slg $sll[0] $sll[1]; $p = @([double]$sgp[0], [double]$sgp[1], $p0[2], $p0[3])
  $ties = New-Object System.Collections.Generic.List[string]; $near = New-Object System.Collections.Generic.List[object]; $seenT = @{}
  foreach ($l in $ADJ[$id]) {
    $oid = if ([string]$l['s'] -eq $id) { [string]$l['t'] } else { [string]$l['s'] }
    if ($seenT.ContainsKey($oid)) { continue }; $seenT[$oid] = 1
    $q0 = $STATEXY[$oid]; if (-not $q0 -or $q0[2]) { continue }
    $qll = $STATELL[$oid]; $q = GXY $slg $qll[0] $qll[1]; if ($q[3] -lt 0.12) { continue }   # over the globe's edge, or on its rim
    $near.Add($q); $ties.Add('M' + (Fx $p[0]) + ' ' + (Fx $p[1]) + 'L' + (Fx $q[0]) + ' ' + (Fx $q[1]))
  }
  $inner = $(if ($ties.Count -and -not $p[2]) { '<path class="map-tie" d="' + ($ties -join '') + '"/>' } else { '' }) + (DotPath 'map-dot-n' $near) + (DotPath 'map-dot-halo' @(, $p)) + (DotPath $(if ($p[2]) { 'map-dot-ap' } else { 'map-dot-me' }) @(, $p))
  $mid = if ($null -eq $n['s']) { 1000 } else { [int][Math]::Round(([double]$n['s'] + $(if ($null -eq $n['e']) { $YEAR } else { [double]$n['e'] })) / 2) }
  $name = [string]$n['n']; $capName = if ($n['c']) { (([string]$n['c'] -split '[,;]')[0] -replace '\s*\([^)]*\)', '').Trim() } else { '' }
  $cap = switch ([int]$p[3]) { 9 { 'Location approximate: shown in present-day ' + (Hx ([string]@($n['mo'])[0])) + '.' }
    { $_ -in 0, 3 } { if ($capName) { 'The dot marks ' + (Hx $capName) + '.' } else { 'The dot marks its capital.' } }
    1 { 'The dot marks its recorded location.' } default { 'The dot marks its capital.' } }
  $href = '/atlas?year=' + $mid + '&amp;focus=' + $id
  return '<figure class="st-locator"><a href="' + $href + '" aria-label="' + (Hx "$name on the atlas") + '">' + (MapGlobe $slg $inner "Globe: where $name lay" 'map-loc') + '</a><figcaption>' + $cap + ' <a href="' + $href + '">On the atlas &rarr;</a></figcaption></figure>'
}
$nState = 0; $redirects = New-Object System.Collections.Generic.List[string]
$REGIONS = [ordered]@{}; foreach ($rg in $REGION.Keys) { $REGIONS[$rg] = New-Object System.Collections.Generic.List[object] }
foreach ($n in $POL['nodes']) { $rg = [string]$n['rg']; if ($rg) { if (-not $REGIONS.Contains($rg)) { $REGIONS[$rg] = New-Object System.Collections.Generic.List[object] }; $REGIONS[$rg].Add($n) } }
foreach ($n in $POL['nodes']) {
  $id = [string]$n['id']
  if ($n['p']) { $redirects.Add('Redirect 301 /state/' + $id + ' ' + $SITE + $n['p']); continue }
  $d = $STX[$id]; if (-not $d) { $d = @{} }
  $path = '/state/' + $id; $url = $SITE + $path; $name = [string]$n['n']; $rg = [string]$n['rg']; $rgl = if ($rg) { RegionLabel $rg } else { [string]$n['b'] }
  # a state told in more detail is gold-linked only in full builds, so a -SkipEntries build keeps its page as it is (as the ladders)
  if ($SkipEntries -and $SMORE.ContainsKey([string]$id) -and (Test-Path "$Repo\state\$id")) { $WROTE[(Join-Path $Repo ('state\' + $id)).ToLowerInvariant()] = 1; $SMNEW[$path] = if ($SM.ContainsKey($path)) { $SM[$path] } else { @('', $TODAY) }; $nState++; continue }
  $yrs = (Span $n) + $(if ($n['x']) { ' (approx.)' } else { '' })
  # lineage
  $preds = New-Object System.Collections.Generic.List[object]; $succs = New-Object System.Collections.Generic.List[object]
  foreach ($l in $ADJ[$id]) {
    $r = [string]$l['r']; $s = [string]$l['s']; $t = [string]$l['t']
    if ($r -eq 'successor-of' -and $s -eq $id) { $preds.Add($NODE[$t]) }; if ($r -eq 'successor-of' -and $t -eq $id) { $succs.Add($NODE[$s]) }
    if ($r -eq 'merged-into' -and $s -eq $id) { $succs.Add($NODE[$t]) }; if ($r -eq 'merged-into' -and $t -eq $id) { $preds.Add($NODE[$s]) }
    if ($r -eq 'split-from' -and $s -eq $id) { $preds.Add($NODE[$t]) }
  }
  $uniq = { param($a) $seenU = @{}; @($a | Where-Object { $k = [string]$_['id']; if ($seenU.ContainsKey($k)) { $false } else { $seenU[$k] = 1; $true } } | Sort-Object @{ e = { if ($null -eq $_['s']) { 0 } else { [double]$_['s'] } } }) }
  $preds = @(& $uniq $preds); $succs = @(& $uniq $succs)
  $col = { param($a) '<span class="col">' + ((@($a) | Select-Object -First 6 | ForEach-Object { '<a href="' + (StateUrl $_) + '">' + (Hx ([string]$_['n'])) + ' <span class="st-conf">' + (Hx (Span $_)) + '</span></a>' }) -join '') + '</span>' }
  $lineage = if ($preds.Count -or $succs.Count) { '<section><h2 class="st-sec-title">Lineage</h2><div class="st-lineage">' + $(if ($preds.Count) { (& $col $preds) + '<span class="arr" aria-hidden="true">&rarr;</span>' } else { '' }) + '<span class="here">' + (Hx $name) + '</span>' + $(if ($succs.Count) { '<span class="arr" aria-hidden="true">&rarr;</span>' + (& $col $succs) } else { '' }) + '</div></section>' } else { '' }
  # dated connections (ConnectionsMap.timeline), without the lineage
  $skip = @{}; foreach ($x in @($preds) + @($succs)) { if ($x) { $skip[[string]$x['id']] = 1 } }
  $tieRows = New-Object System.Collections.Generic.List[object]; $qq = 0
  foreach ($l in $ADJ[$id]) {
    $oid = if ([string]$l['s'] -eq $id) { [string]$l['t'] } else { [string]$l['s'] }; $o = $NODE[$oid]
    $f = $l['f']; $u = $l['u']
    if ([string]$l['r'] -eq 'successor-of' -and $null -eq $f -and $null -ne $NODE[[string]$l['s']]['s']) { $f = $NODE[[string]$l['s']]['s']; if ($null -eq $u) { $u = $f } }
    if ($null -eq $f) { $f = [Math]::Max($(if ($null -eq $n['s']) { -1e9 } else { [double]$n['s'] }), $(if ($null -eq $o['s']) { -1e9 } else { [double]$o['s'] })) }
    if ($null -eq $u) { $u = [Math]::Min($(if ($null -eq $n['e']) { 2030 } else { [double]$n['e'] }), $(if ($null -eq $o['e']) { 2030 } else { [double]$o['e'] })) }
    if ([double]$f -le -1e9) { $f = $u }
    if ($skip.ContainsKey($oid)) { continue }
    $sent = [string]$NODE[[string]$l['s']]['n'] + ' ' + $(if ($REL.ContainsKey([string]$l['r'])) { $REL[[string]$l['r']] } else { [string]$l['r'] }) + ' ' + [string]$NODE[[string]$l['t']]['n']
    $tieRows.Add([pscustomobject]@{ o = $o; name = [string]$o['n']; sent = $sent; f = [double]$f; u = [Math]::Max([double]$u, [double]$f); q = $qq++ })
  }
  $tieRows = @($tieRows | Sort-Object @{ e = { $_.f } }, @{ e = { $_.q } })
  $ties = ''
  if ($tieRows.Count) {
    $sbT = New-Object Text.StringBuilder; [void]$sbT.Append('<section><h2 class="st-sec-title">Connections (' + $tieRows.Count + ')</h2><ul class="st-ties">')
    foreach ($r in ($tieRows | Select-Object -First 60)) {
      $s = Hx $r.sent; $nm = Hx $r.name; $ix = $s.LastIndexOf($nm); if ($ix -ge 0) { $s = $s.Substring(0, $ix) + '<a href="' + (StateUrl $r.o) + '">' + $nm + '</a>' + $s.Substring($ix + $nm.Length) }
      [void]$sbT.Append('<li><span>' + $s + '</span><span class="dt">' + $(if ($r.f -eq $r.u) { Yr $r.f } else { (Yr $r.f) + ' – ' + (Yr $r.u) }) + '</span></li>')
    }
    [void]$sbT.Append('</ul>'); if ($tieRows.Count -gt 60) { [void]$sbT.Append('<p class="st-conf">' + ($tieRows.Count - 60) + ' more on the <a href="/connections#' + $id + '">connections map</a>.</p>') }
    $ties = $sbT.Append('</section>').ToString()
  }
  # figure or emblem
  $img = [string]$d['img']; $sz = $null; $imgLd = $null
  if ($img -and (Test-Path (Join-Path $Repo ($img.TrimStart('/') -replace '/', '\')))) {
    $sz = ImgSize $img; $cr = $d['cr']; $a = if ($cr) { [Net.WebUtility]::HtmlDecode([string]$cr['a']) } else { '' }; $lic = if ($cr) { [string]$cr['l'] } else { '' }; $src = if ($cr) { [string]$cr['s'] } else { '' }
    $fig = '<figure class="st-fig"><img src="' + $img + '" alt="' + (Hx $name) + '"' + $(if ($sz) { ' width="' + $sz[0] + '" height="' + $sz[1] + '"' } else { ' width="320"' }) + '></figure>'   # its credit is on /credits/
    $imgLd = ImageLd $img $(if ($sz) { $sz[0] }) $(if ($sz) { $sz[1] }) $a $lic $src
  } else {
    $img = ''; $lo = -3000; $hi = 2025; $s0 = if ($null -eq $n['s']) { $lo } else { [Math]::Max($lo, [double]$n['s']) }; $e0 = if ($null -eq $n['e']) { $hi } else { [Math]::Min($hi, [double]$n['e']) }
    $left = ($s0 - $lo) / ($hi - $lo) * 100; $width = [Math]::Max(1.2, ($e0 - $s0) / ($hi - $lo) * 100)
    $fig = '<div class="st-emblem" role="img" aria-label="' + (Hx ((TypeLabel $n['t']) + ', ' + $yrs)) + '"><svg viewBox="0 0 100 100" aria-hidden="true">' + $EMBLEM[(EmblemKind $n)] + '</svg>' +
      '<p class="st-emblem-type">' + (Hx (TypeLabel $n['t'])) + '</p><p class="st-emblem-region">' + (Hx $rgl) + '</p>' +
      '<div class="st-span" aria-hidden="true"><span class="st-span-bar" style="left:' + $left.ToString('0.00', [Globalization.CultureInfo]::InvariantCulture) + '%;width:' + $width.ToString('0.00', [Globalization.CultureInfo]::InvariantCulture) + '%"></span></div>' +
      '<div class="st-span-axis" aria-hidden="true"><span>3000 BCE</span><span>1 CE</span><span>2000</span></div></div>'
  }
  $c1 = CentOf $n['s']; $c2 = if ($null -eq $n['e']) { Century $YEAR } else { CentOf $n['e'] }
  $centDd = if (-not $c1) { '' } elseif ($c1 -eq $c2) { CentLink $c1 } else { (CentLink $c1) + ' – ' + (CentLink $c2) }
  $facts = '<dl class="st-facts"><dt>Years</dt><dd>' + (Hx $yrs) + '</dd>' + $(if ($centDd) { '<dt>' + $(if ($c1 -eq $c2) { 'Century' } else { 'Centuries' }) + '</dt><dd>' + $centDd + '</dd>' } else { '' }) +
    '<dt>Type</dt><dd>' + (Hx (TypeLabel $n['t'])) + '</dd>' + $(if ($n['m']) { '<dt>Character</dt><dd>' + (Hx ([string]$n['m'])) + '</dd>' } else { '' }) +
    $(if ($n['c']) { '<dt>Capital</dt><dd>' + (Hx ([string]$n['c'])) + '</dd>' } else { '' }) + $(if ($d['ru'] -and @($d['ru']).Count) { '<dt>Rulers</dt><dd>' + (Hx ((@($d['ru']) | ForEach-Object { [string]$_ }) -join ', ')) + '</dd>' } else { '' }) +
    $(if ($d['re']) { '<dt>Religion</dt><dd>' + (Hx ([string]$d['re'])) + '</dd>' } else { '' }) + $(if ($d['la']) { '<dt>Language</dt><dd>' + (Hx ([string]$d['la'])) + '</dd>' } else { '' }) +
    $(if ($n['mo'] -and @($n['mo']).Count) { '<dt>Today</dt><dd>' + ((@($n['mo']) | ForEach-Object { CountryLink ([string]$_) }) -join ', ') + '</dd>' } else { '' }) +
    $(if ($n['a'] -and @($n['a']).Count) { '<dt>Also</dt><dd>' + (Hx ((@($n['a']) | ForEach-Object { [string]$_ }) -join ', ')) + '</dd>' } else { '' }) + '</dl>'
  $locator = StateLocator $n
  $text = if ($d['o']) { '<h2>Origins</h2><p>' + (Rich ([string]$d['o'])) + '</p><h2>Rule and society</h2><p>' + (Rich ([string]$d['r'])) + '</p><h2>' + $(if ($null -eq $n['e']) { 'To the present' } else { 'Decline and legacy' }) + '</h2><p>' + (Rich ([string]$d['e'])) + '</p>' + $(if ([string]$d['c'] -eq 'low') { '<p class="st-conf">Few sources survive for this state; details are uncertain.</p>' } else { '' }) }
          else { '<p class="st-pending">A written history of this state is in preparation. Its dates, connections and lineage are below.</p>' }
  if ($SMORE.ContainsKey([string]$id)) {   # told in more detail: gold-linked with the state's years as context, as the entries' longer texts
    $smH = New-Object Text.StringBuilder; $smCtx = @($(if ($null -eq $n['s']) { -3000 } else { [int]$n['s'] }), $(if ($null -eq $n['e']) { 2030 } else { [int]$n['e'] }))
    $script:OWNTWOALL = $true
    foreach ($smS in $SMORE[[string]$id]['s']) { [void]$smH.Append('<h2 class="st-deep-h">' + (Hx ([string]$smS[0])) + '</h2>'); foreach ($smP in $smS[1]) { [void]$smH.Append('<p>' + (MoreUnlink (LinkDesc ([string]$smP) '' $smCtx) '') + '</p>') } }
    $script:OWNTWOALL = $false
    $smT = [string]$SMORE[[string]$id]['t']
    if ($smT) { [void]$smH.Append('<p class="enc-more-src">This account follows the Wikipedia article <a href="https://en.wikipedia.org/wiki/' + [Uri]::EscapeDataString($smT.Replace(' ', '_')) + '" rel="noopener">“' + (Hx $smT) + '”</a> (CC BY-SA 4.0).</p>') }
    $text += '<section class="st-deep enc-more">' + $smH.ToString() + '</section>'
  }
  $crumb = Crumbs @(@('Home', '/'), @('States', '/state/'), @($rgl, $(if ($rg) { '/state/browse/' + $rg } else { $null })), @($name, $null))
  $body = '<main id="main" class="st-page ref-page">' + "`n<div class=`"st-wrap`">`n" + $crumb[0] + "`n<article class=`"st-article`">`n" +
    '<header><p class="st-kicker">' + (Hx (TypeLabel $n['t'])) + ' · ' + (Hx $rgl) + '</p><h1 class="st-title">' + (Hx $name) + '</h1><p class="st-meta">' + (Hx $yrs) + $(if ($n['c']) { ' · capital ' + (Hx ([string]$n['c'])) } else { '' }) + "</p></header>`n" +
    $(if ($d['t']) { '<p class="st-teaser">' + (Hx ([string]$d['t'])) + "</p>`n" } else { '' }) +
    '<div class="st-body"><div class="st-text">' + $text + '</div><aside class="st-side">' + $fig + $facts + $locator + "</aside></div>`n" + $lineage + "`n" +
    '<section class="st-mapwrap" id="connections" hidden><h2 class="st-sec-title">On the connections map</h2><div class="cx-map" id="st-map" data-id="' + $id + '"></div><a class="st-maplink" href="/connections#' + $id + '">Open the full map &rarr;</a></section>' + "`n" + $ties + "`n" +
    $(if ($rg) { '<p class="enc-article-foot"><a class="enc-random-link" href="/state/browse/' + $rg + '">More states of ' + (Hx $rgl) + ' &rarr;</a></p>' + "`n" } else { '' }) +
    (CiteBox $name $url 'The Epoch Institute States Register') + "`n" +
    '<p class="ref-updated"><span>Last reviewed ' + $Reviewed + '</span><a class="enc-random-link" href="/state/" data-random="state">Random state &#8635;</a></p>' + "`n</article>`n</div>`n</main>`n"
  $tYears = SpanShort $n['s'] $n['e']
  $teaser = if ($d['t']) { [string]$d['t'] } else { "$name ($yrs): a $(TypeLabel $n['t']) of $rgl, with its lineage and connections." }
  # the description names its state (31 Oct 2026: 3,971 teasers began "A minor chiefship of …", and four pairs of states
  # shared one): "Abdallab Sheikhdom (1504–1821): the Arab sheikhdom of Qerri, …"
  $stCore = ($name -replace '^(the )?((Grand|Prince|Arch)[ -])?(Kingdom|Principality|Duchy|County|Emirate|Sultanate|Republic|Empire|Khanate|Margraviate|Bishopric|Lordship|Chiefdom|Caliphate|Imamate|Confederation|Federation|Colony|Protectorate|Territory|State|Dominion|Electorate|Landgraviate|Despotate|Exarchate|Satrapy|Province|Free City|City|Kingdoms) of (the )?', '') -replace ' \(.*$', ''
  if ($teaser.IndexOf($stCore, [StringComparison]::OrdinalIgnoreCase) -lt 0) { $teaser = (NameYears $name $tYears) + ': ' + $(if ($teaser -cmatch '^(A|An|The) ') { $teaser.Substring(0, 1).ToLowerInvariant() + $teaser.Substring(1) } else { $teaser }) }
  $desc = [EpochBuild.W]::Summary($teaser, 155)
  $ld = $crumb[1] + ',' + (ArticleLd $name $desc $path 'Country' $name @($n['a'] | Where-Object { $_ }) $imgLd)
  # with Wikidata's description where the title still keeps " — States" (so it never equals an entry's title)
  $stNY = NameYears $name $tYears; $stLab = WdLabel ('s:' + $id)
  $stTitle = if ($stLab -and ("${stNY}: $stLab — States").Length -le 70) { "${stNY}: $stLab — States — The Epoch Institute" } else { "$stNY — States — The Epoch Institute" }
  Emit $path (Page @{ title = $stTitle; desc = $desc; path = $path; type = 'article'; img = $img; imgW = $(if ($sz) { $sz[0] }); imgH = $(if ($sz) { $sz[1] }); ld = $ld; nav = 'states'; body = $body })
  $nState++; if (($nState % 1000) -eq 0) { Say "  $nState states" }
}
Say "state pages: $nState, redirects to profiles: $($redirects.Count)"
$ht = "# Generated by scripts/build-pages.ps1. State pages are extensionless HTML; states that have a full profile live at /empire/<slug>.`n<FilesMatch `"^[a-z0-9-]+$`">`n  ForceType text/html`n</FilesMatch>`n" + ($redirects -join "`n") + "`n"
if ([EpochBuild.W]::WriteIfChanged("$Repo\state\.htaccess", $ht)) { $NWRITE++ }; $WROTE["$Repo\state\.htaccess".ToLowerInvariant()] = 1
# states by region
$REGIONBAR = '<nav class="ref-letters ref-regions" aria-label="Regions">' + (($REGIONS.Keys | Where-Object { $REGIONS[$_].Count } | ForEach-Object { '<a href="/state/browse/' + $_ + '">' + (Hx (RegionLabel $_)) + '</a>' }) -join '') + '</nav>'
foreach ($rg in @($REGIONS.Keys)) {
  $lst = @($REGIONS[$rg] | Sort-Object @{ e = { if ($null -eq $_['s']) { -1e9 } else { [double]$_['s'] } } }, @{ e = { [string]$_['n'] } }); if (-not $lst.Count) { continue }
  $path = '/state/browse/' + $rg; $rgl = RegionLabel $rg
  $crumb = Crumbs @(@('Home', '/'), @('States', '/state/'), @($rgl, $null))
  $sb = New-Object Text.StringBuilder(60000)
  [void]$sb.Append('<main id="main" class="st-page ref-page">' + "`n<div class=`"st-wrap`">`n" + $crumb[0] + "`n")
  $from = Yr $lst[0]['s']
  [void]$sb.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">States of ' + (Hx $rgl) + '</h1><p class="ref-lede">' + $lst.Count + ' kingdoms, principalities, republics, chiefdoms and other states, in order of their founding.</p></header>' + "`n")
  [void]$sb.Append($REGIONBAR.Replace('browse/' + $rg + '">', 'browse/' + $rg + '" aria-current="page">') + "`n")
  $cur = $null
  foreach ($n in $lst) {
    $c = if ($null -eq $n['s']) { 'Undated' } else { Century ([int][Math]::Round([double]$n['s'])) }
    if ($c -ne $cur) { if ($cur) { [void]$sb.Append('</ul></section>') }; [void]$sb.Append('<section class="ref-group"><h2>' + (Hx ($c.Substring(0, 1).ToUpperInvariant() + $c.Substring(1))) + '</h2><ul class="st-list">'); $cur = $c }
    [void]$sb.Append('<li class="st-item"><a href="' + (StateUrl $n) + '"><span class="st-name">' + (Hx ([string]$n['n'])) + '</span><span class="st-yrs">' + (Hx (Span $n)) + '</span><span class="st-sub"><b>' + $(if ($n['p']) { 'profile' } else { Hx (TypeLabel $n['t']) }) + '</b>' + $(if ($n['mo'] -and @($n['mo']).Count) { ' · today ' + (Hx ((@($n['mo']) | Select-Object -First 3 | ForEach-Object { [string]$_ }) -join ', ')) } else { '' }) + '</span></a></li>')
  }
  [void]$sb.Append("</ul></section>`n</div>`n</main>`n")
  $title = "States of $rgl`: $($lst.Count) Historical States — The Epoch Institute"
  $desc = [EpochBuild.W]::Summary("$($lst.Count) historical states of $rgl, from $from to the present: kingdoms, principalities, republics and more, each with a short history, lineage and connections.", 155)
  Emit $path (Page @{ title = $title; desc = $desc; path = $path; type = 'website'; ld = ($crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"url":' + (Js ($SITE + $path)) + '}'); nav = 'states'; body = $sb.ToString() })
}
Say 'state region pages done'

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Today in History: one page per day
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
$INTL = ReadJson "$Repo\data\international-days.json"   # ($HIST was read for the years)
$DAYS = @($HIST.Keys | Sort-Object)
function DaySlug([string]$k) { $MONTHS[[int]$k.Substring(0, 2) - 1].ToLowerInvariant() + '-' + [int]$k.Substring(3, 2) }
function DayLabel([string]$k) { "$([int]$k.Substring(3, 2)) $($MONTHS[[int]$k.Substring(0, 2) - 1])" }
function MonthCal([int]$mo, [string]$curKey) {
  $sb = New-Object Text.StringBuilder; [void]$sb.Append('<div class="day-cal-month"><h3><a href="/today-in-history/' + $MONTHS[$mo - 1].ToLowerInvariant() + '">' + $MONTHS[$mo - 1] + '</a></h3><ol class="day-cal">')
  foreach ($k in ($DAYS | Where-Object { [int]$_.Substring(0, 2) -eq $mo })) { $dn = [int]$k.Substring(3, 2); if ($k -eq $curKey) { [void]$sb.Append('<li><span aria-current="page">' + $dn + '</span></li>') } else { [void]$sb.Append('<li><a href="/today-in-history/' + (DaySlug $k) + '">' + $dn + '</a></li>') } }
  return $sb.Append('</ol></div>').ToString()
}
# the event's picture: an entry its title names first (Chaucer's portrait for "Geoffrey Chaucer dies in London"),
# then its own linked entries
function EvImg($ev, $titleSlugs) {
  foreach ($s in @($titleSlugs)) { if ($s -and $BY.ContainsKey($s) -and $BY[$s].img) { return , @([string]$BY[$s].img, [string]$s) } }
  foreach ($lk in @($ev['links'])) { if ($lk -and $BY.ContainsKey([string]$lk[0]) -and $BY[[string]$lk[0]].img) { return , @([string]$BY[[string]$lk[0]].img, [string]$lk[0]) } }
  return $null
}
function LinkedSlugs([string]$html) { @([regex]::Matches($html, 'href="/encyclopedia/([^"]+)"') | ForEach-Object { $_.Groups[1].Value }) }
function YearsAgo([double]$y) { [int]($YEAR - $y - $(if ($y -lt 0) { 1 } else { 0 })) }   # no year 0: 49 BCE to 2026 is 2,074 years
# Born and died on this day: scripts/day-people.tsv (mm-dd, b or d, year, slug), Wikipedia's "On this day" births and
# deaths kept only where Wikidata gives the same day and the entry the same year (scratchpad days\r3-people.js)
$DAYPPL = @{}
if (Test-Path "$Repo\scripts\day-people.tsv") {
  foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\day-people.tsv", $U8)) {
    if (-not $l -or $l.StartsWith('#')) { continue }; $c = $l.Split("`t"); if ($c.Count -lt 4 -or -not $BY.ContainsKey($c[3])) { continue }
    if (-not $DAYPPL.ContainsKey($c[0])) { $DAYPPL[$c[0]] = New-Object Collections.Generic.List[object] }
    $DAYPPL[$c[0]].Add([pscustomobject]@{ k = $c[1]; y = [int]$c[2]; o = $BY[$c[3]] })
  }
}
# the 12 best known (profiles that mention them, a picture) in year order, the rest folded
function DayPplList($rows) {
  $top = @($rows | Sort-Object @{ e = { $_.o.emp.Count * 3 + $(if ($_.o.img) { 4 } else { 0 }) }; Descending = $true }, @{ e = { $_.y } } | Select-Object -First 12 | Sort-Object y)
  $rest = @($rows | Where-Object { $top -notcontains $_ } | Sort-Object y)
  $li = { param($r) '<li><a href="/encyclopedia/' + $r.o.slug + '">' + $(if ($r.o.img) { '<img src="' + (ThumbOf $r.o.img) + '" alt="" loading="lazy" width="44" height="44">' } else { (PhSpan $r.o) }) + '<span><span class="nm">' + (Hx $r.o.name) + '</span><span class="tp">' + (Hx ([string]$r.o.dates)) + '</span></span></a></li>' }
  $h = '<ul class="enc-seealso">' + (($top | ForEach-Object { & $li $_ }) -join '') + '</ul>'
  if ($rest.Count) { $h += '<details class="cen-all"><summary>Show ' + $rest.Count + ' more</summary><ul class="enc-seealso">' + (($rest | ForEach-Object { & $li $_ }) -join '') + '</ul></details>' }
  $h
}
New-Item -ItemType Directory -Force "$Repo\data\days" | Out-Null
$daysAll = New-Object Text.StringBuilder; $nDayPics = 0; $nDayLinks = 0
# a month tile's picture: a person, event or work the event's TITLE names (a place or state named in passing gave a
# modern view of Vienna to Mozart's death and a flag to Pearl Harbor)
function MonImg($monSlugs) { foreach ($monSl in @($monSlugs)) { if ($monSl -and $BY.ContainsKey([string]$monSl)) { $monO = $BY[[string]$monSl]; if ($monO.img -and @('person', 'event', 'work') -contains [string]$monO.type) { return , @([string]$monO.img, [string]$monSl) } } }; return $null }
$MONEV = @{}; foreach ($monI in 1..12) { $MONEV[$monI] = New-Object Collections.Generic.List[object] }   # each month's events with their weight, for the month pages
for ($di = 0; $di -lt $DAYS.Count; $di++) {
  $k = $DAYS[$di]; $evs = @($HIST[$k] | Sort-Object @{ e = { [double]$_['year'] } }); $lbl = DayLabel $k; $path = '/today-in-history/' + (DaySlug $k)
  # the descriptions are linked with the encyclopedia's patterns, compiled only in full builds: -SkipEntries keeps the
  # day pages (and data/days) as they are, like the entry pages
  if ($SkipEntries) { $WROTE[(Join-Path $Repo ('today-in-history\' + (DaySlug $k))).ToLowerInvariant()] = 1; $SMNEW[$path] = if ($SM.ContainsKey($path)) { $SM[$path] } else { @('', $TODAY) }; continue }
  $pk = $DAYS[($di - 1 + $DAYS.Count) % $DAYS.Count]; $nk = $DAYS[($di + 1) % $DAYS.Count]
  $crumb = Crumbs @(@('Home', '/'), @('Today in History', '/today-in-history/'), @($lbl, $null))
  # each event's description with gold links (its year decides between entries of one name), and the entries its title names
  $DH = New-Object string[] $evs.Count; $TS = New-Object object[] $evs.Count
  for ($ei = 0; $ei -lt $evs.Count; $ei++) {
    $yr = [double]$evs[$ei]['year']; $cx = @($yr, $yr)
    $DH[$ei] = LinkDesc ([string]$evs[$ei]['description']) '' $cx; $nDayLinks += ([regex]::Matches($DH[$ei], 'class="enc-link"')).Count
    $TS[$ei] = LinkedSlugs (LinkDesc ([string]$evs[$ei]['title']) '' $cx)
  }
  # the day's anniversary piece: the roundest centenary, else half-century, else quarter, else the oldest event
  $hero = $null; $heroScore = -1; $heroIdx = -1
  for ($ei = 0; $ei -lt $evs.Count; $ei++) {
    $ago = YearsAgo ([double]$evs[$ei]['year']); if ($ago -le 0) { continue }
    $sc = if ($ago % 100 -eq 0) { 300 } elseif ($ago % 50 -eq 0) { 200 } elseif ($ago % 25 -eq 0) { 100 } else { 0 }
    if ((EvImg $evs[$ei] $TS[$ei])) { $sc += 10 }
    if ($sc -gt $heroScore) { $heroScore = $sc; $hero = $evs[$ei]; $heroIdx = $ei }
  }
  $heroImg = if ($hero) { EvImg $hero $TS[$heroIdx] } else { $null }; if ($heroImg) { $nDayPics++ }
  $sb = New-Object Text.StringBuilder(20000)
  [void]$sb.Append('<main id="main" class="day-page ref-page">' + "`n<div class=`"day-wrap`">`n" + $crumb[0] + "`n")
  [void]$sb.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">' + $lbl + ' in history</h1><p class="ref-lede">' + $evs.Count + ' events that happened on ' + $lbl + ', from ' + (Hx ([string]$evs[0]['yearDisplay'])) + ' to ' + (Hx ([string]$evs[-1]['yearDisplay'])) + ".</p></header>`n")
  $intlDay = $INTL[$k]
  if ($intlDay) { [void]$sb.Append('<div class="tih-pinned-card"><p class="tih-pinned-label">International day</p><p class="tih-pinned-title">' + (Hx ([string]$intlDay['name'])) + '</p><p class="tih-pinned-desc">' + (Hx ([string]$intlDay['description'])) + "</p></div>`n") }
  [void]$sb.Append('<ol class="day-events">')
  $ej = New-Object Collections.Generic.List[string]   # the same day for the home page strip and the Today in History page
  for ($ei = 0; $ei -lt $evs.Count; $ei++) {
    $ev = $evs[$ei]; $evTags = ''; $lkJs = New-Object Collections.Generic.List[string]
    if ($ev['profile']) { $evTags += '<a class="tih-tag tih-tag-profile" href="' + (Hx ([string]$ev['profile'][1])) + '">' + (Hx ([string]$ev['profile'][0])) + '</a>' }
    foreach ($lk in @($ev['links'])) { if ($lk -and $BY.ContainsKey([string]$lk[0])) { $evTags += '<a class="tih-tag enc-link" href="/encyclopedia/' + $lk[0] + '">' + (Hx ([string]$lk[1])) + '</a>'; $lkJs.Add('[' + (Js ([string]$lk[0])) + ',' + (Js ([string]$lk[1])) + ']') } }
    $ago = YearsAgo ([double]$ev['year'])
    $isHero = ($ei -eq $heroIdx)
    $im = if ($isHero) { $heroImg } else { $null }   # one strong picture per day: only the anniversary card
    $yd = [string]$ev['yearDisplay']; if ($yd -match '^\d+$') { $yd += ' CE' }   # bare years read as CE, like everywhere else
    $thumb = if ($im) { '<a class="tih-event-thumb" href="/encyclopedia/' + $im[1] + '" tabindex="-1" aria-hidden="true"><img src="' + (Hx $im[0]) + '" alt="" loading="lazy" width="168" height="112"></a>' } else { '' }
    [void]$sb.Append('<li class="tih-event-card' + $(if ($im) { ' tih-has-thumb' } else { '' }) + $(if ($isHero) { ' tih-event-hero' } else { '' }) + '">' + $(if ($isHero) { '<p class="tih-hero-kicker">&#10022; Anniversary of the day</p>' } else { '' }) + $thumb + '<div class="tih-event-main"><p class="tih-event-year">' + $(if ($YEARSET.Contains([int][Math]::Round([double]$ev['year']))) { '<a href="' + (YearHref ([int][Math]::Round([double]$ev['year']))) + '">' + (Hx $yd) + '</a>' } else { Hx $yd }) + $(if ($ago -gt 0) { ' <span class="tih-ago">' + $ago.ToString('N0', $INV) + ' years ago</span>' } else { '' }) + '</p><h2 class="tih-event-title">' + (Hx ([string]$ev['title'])) + '</h2><p class="tih-event-desc">' + $DH[$ei] + '</p>' + $(if ($evTags) { '<div class="tih-tags">' + $evTags + '</div>' } else { '' }) + '</div></li>')
    $ej.Add('{"year":' + ([double]$ev['year']).ToString($INV) + ',"yearDisplay":' + (Js $yd) + ',"title":' + (Js ([string]$ev['title'])) + ',"description":' + (Js ([string]$ev['description'])) + ',"html":' + (Js $DH[$ei]) + ',"links":[' + ($lkJs -join ',') + ']' + $(if ($ev['profile']) { ',"profile":[' + (Js ([string]$ev['profile'][0])) + ',' + (Js ([string]$ev['profile'][1])) + ']' } else { '' }) + '}')
  }
  [void]$sb.Append("</ol>`n")
  if ($DAYPPL.ContainsKey($k)) {
    $bo = @($DAYPPL[$k] | Where-Object { $_.k -eq 'b' }); $de = @($DAYPPL[$k] | Where-Object { $_.k -eq 'd' })
    if ($bo.Count) { [void]$sb.Append('<section class="day-ppl" aria-labelledby="day-born"><h2 class="ref-sec-title" id="day-born">Born on ' + $lbl + ' <span class="n">' + $bo.Count + '</span></h2>' + (DayPplList $bo) + "</section>`n") }
    if ($de.Count) { [void]$sb.Append('<section class="day-ppl" aria-labelledby="day-died"><h2 class="ref-sec-title" id="day-died">Died on ' + $lbl + ' <span class="n">' + $de.Count + '</span></h2>' + (DayPplList $de) + "</section>`n") }
    [void]$sb.Append('<p class="day-ppl-note">Dates as the sources give them: in the Julian calendar before 1582, and in some countries for longer (Britain until 1752, Russia until 1918). Only people whose day of birth or death the records agree on are listed.</p>' + "`n")
  }
  # data/days/<mm-dd>.json: one day for the home page strip and the Today in History page (not the whole year)
  $dayJs = '{"k":' + (Js $k) + ',"events":[' + ($ej -join ',') + '],"hero":' + $heroIdx + ',"pic":' + $(if ($heroImg) { '[' + (Js $heroImg[0]) + ',' + (Js $heroImg[1]) + ']' } else { 'null' }) + ',"intl":' + $(if ($intlDay) { '{"name":' + (Js ([string]$intlDay['name'])) + ',"description":' + (Js ([string]$intlDay['description'])) + '}' } else { 'null' }) + "}`n"
  # the song of the day (the home page's "Song of the Day"): of the songs with a checked performance that suit Kids mode,
  # in order of year, the one at the day of the year times a prime stride, so neighbouring days differ in age and place
  if ($SONGDAY.Count) {
    $sdDoy = ([datetime]::ParseExact("2024-$k", 'yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture)).DayOfYear
    $sdStride = $(if ($SONGDAY.Count % 37) { 37 } else { 41 }); $sdS = $SONGDAY[($sdDoy * $sdStride) % $SONGDAY.Count]
    $dayJs = $dayJs.TrimEnd().Substring(0, $dayJs.TrimEnd().Length - 1) + ',"song":[' + (Js ([string]$sdS['slug'])) + ',' + (Js ([string]$sdS['title'])) + ',' + (Js ([string]$sdS['culture'])) + ',' + (Js (SongYear $sdS)) + ',' + (Js ([string]$sdS['kid'])) + ',' + $(if ($sdS['text']) { 1 } else { 0 }) + ',' + (Js ([string]$sdS['video']['id'])) + ',' + (Js ([string]$sdS['video']['channel'])) + "]}`n"
  }
  # born on this day (the home page's card): the four best known with a picture, in year order [slug, name, dates, thumb, year]
  if ($DAYPPL.ContainsKey($k)) {
    $bj = @($DAYPPL[$k] | Where-Object { $_.k -eq 'b' -and $_.o.img } | Sort-Object @{ e = { $_.o.emp.Count }; Descending = $true }, @{ e = { $_.y } } | Select-Object -First 4 | Sort-Object y | ForEach-Object { '[' + (Js $_.o.slug) + ',' + (Js $_.o.name) + ',' + (Js ([string]$_.o.dates)) + ',' + (Js (ThumbOf $_.o.img)) + ',' + $_.y + ']' })
    if ($bj.Count) { $dayJs = $dayJs.TrimEnd().Substring(0, $dayJs.TrimEnd().Length - 1) + ',"born":[' + ($bj -join ',') + "]}`n" }
  }
  if ([EpochBuild.W]::WriteIfChanged("$Repo\data\days\$k.json", $dayJs)) { $NWRITE++ }
  [void]$daysAll.Append($dayJs)
  [void]$sb.Append('<nav class="ref-prevnext" aria-label="Neighbouring days"><a class="prev" rel="prev" href="/today-in-history/' + (DaySlug $pk) + '"><span class="lbl">&larr; Previous day</span><span class="nm">' + (DayLabel $pk) + '</span></a><a class="next" rel="next" href="/today-in-history/' + (DaySlug $nk) + '"><span class="lbl">Next day &rarr;</span><span class="nm">' + (DayLabel $nk) + "</span></a></nav>`n")
  [void]$sb.Append('<section class="day-cal-wrap" aria-label="Other days of ' + $MONTHS[[int]$k.Substring(0, 2) - 1] + '">' + (MonthCal ([int]$k.Substring(0, 2)) $k) + '<p><a class="enc-random-link" href="/today-in-history/">All days of the year &rarr;</a></p></section>' + "`n</div>`n</main>`n")
  $dHasPpl = $DAYPPL.ContainsKey($k)
  $title = "What Happened on $lbl in History" + $(if ($dHasPpl) { ": Events, Births and Deaths" } else { "" }) + " — The Epoch Institute"
  # the snippet leads with the day's best-known events (Nov 2026; until then the first three in year order, often the
  # most obscure): an event weighs what its best-known subject weighs, by the Wikipedia editions with an article on it
  # (entry-wikidata.tsv sitelinks): the entries its title links, else those of its text; places and states are not
  # subjects (Rome or Europe in a sentence says nothing of the event's fame); the three heaviest shown in year order
  $evW = @(for ($ei = 0; $ei -lt $evs.Count; $ei++) {
    # a place or state the title names counts half (Hiroshima, Hastings: the event's own place); in the text, only people,
    # events, works and the like count (a passing "Rome" or "Europe" says nothing of the event)
    $evWt = 0
    foreach ($evSl in @($TS[$ei] | Where-Object { $_ })) { $evO = $BY[[string]$evSl]; if ($evO -and $EWD[[string]$evSl]) { $evF = [int]$EWD[[string]$evSl][4]; if ($evO.type -eq 'place' -or $evO.type -eq 'polity') { $evF = [int]($evF / 2) }; $evWt = [Math]::Max($evWt, $evF) } }
    foreach ($evM in [regex]::Matches($DH[$ei], 'href="/encyclopedia/([a-z0-9-]+)"')) { $evSl = $evM.Groups[1].Value; $evO = $BY[$evSl]; if ($evO -and $evO.type -ne 'place' -and $evO.type -ne 'polity' -and $EWD[$evSl]) { $evWt = [Math]::Max($evWt, [int]$EWD[$evSl][4]) } }
    [pscustomobject]@{ i = $ei; w = $evWt } })
  $evTop = @($evW | Sort-Object @{ e = { -$_.w } }, @{ e = { $_.i } } | Select-Object -First 3 | Sort-Object i | ForEach-Object { $evs[$_.i] })
  foreach ($evWi in $evW) { $MONEV[[int]$k.Substring(0, 2)].Add([pscustomobject]@{ k = $k; ev = $evs[$evWi.i]; w = $evWi.w; im = (MonImg $TS[$evWi.i]) }) }
  $desc = [EpochBuild.W]::Summary("On $lbl in history: " + ((@($evTop | ForEach-Object { [string]$_['yearDisplay'] + ', ' + [string]$_['title'] })) -join '; ') + $(if ($dHasPpl) { '; and the births and deaths of the day.' } else { '.' }), 155)
  $ogD = '/images/og/day-' + (DaySlug $k) + '.jpg'
  Emit $path (Page @{ title = $title; desc = $desc; path = $path; type = 'website'; img = $(if (Test-Path (Join-Path $Repo ($ogD.TrimStart('/') -replace '/', '\'))) { $ogD }); imgW = 1200; imgH = 630; ld = ($crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js ($SITE + $path)) + '}'); nav = 'today'; body = $sb.ToString() })
}
# ── The months in history (/today-in-history/<month>, Nov 2026): the month's best-known events (the weights the day
# pages' descriptions use, two a day at most, thirty in all, in day order), the best-known people born and died in it,
# its festivals and songs (scripts/months.tsv, chosen by hand: mm TAB fest|song TAB slugs; the build STOPS on a slug
# without an entry or a song), the international days, and the month's calendar. Linked from every day's calendar.
# Script-level names start with mon. Built only with the day pages (a -SkipEntries build keeps them).
$MONNOTE = @{}
foreach ($monL in [IO.File]::ReadAllLines("$PSScriptRoot\months.tsv", $U8)) {
  if (-not $monL.Trim() -or $monL.StartsWith('#')) { continue }; $monC = $monL.Split("`t"); if ($monC.Count -lt 3 -or $monC[1] -notmatch '^(fest|song)$') { throw "months.tsv: cannot read '$monL'" }
  $MONNOTE[$monC[0] + ':' + $monC[1]] = @($monC[2].Split(',') | ForEach-Object { $_.Trim() } | Where-Object { $_ })
}
$MONSONG = @{}; foreach ($sg in $SONGS) { $MONSONG[[string]$sg['slug']] = $sg }
function MonYear([double]$monY) { if ($monY -lt 0) { "$([int](-$monY)) BCE" } else { "$([int]$monY)" } }
function MonTile([string]$monHref, [string]$monImg, [string]$monPh, [string]$monNm, [string]$monTp) {
  '<li><a href="' + $monHref + '">' + $(if ($monImg) { '<img src="' + (ThumbOf $monImg) + '" alt="" loading="lazy" width="44" height="44">' } else { '<span class="ph ph-' + $monPh + '" aria-hidden="true"></span>' }) + '<span><span class="nm">' + (Hx $monNm) + '</span><span class="tp">' + (Hx $monTp) + '</span></span></a></li>'
}
for ($monI = 1; $monI -le 12; $monI++) {
  $monName = $MONTHS[$monI - 1]; $monPath = '/today-in-history/' + $monName.ToLowerInvariant(); $monKey = $monI.ToString('00')
  if ($SkipEntries) {
    $monFile = Join-Path $Repo ('today-in-history\' + $monName.ToLowerInvariant())
    if (Test-Path $monFile) { $WROTE[$monFile.ToLowerInvariant()] = 1; $SMNEW[$monPath] = if ($SM.ContainsKey($monPath)) { $SM[$monPath] } else { @('', $TODAY) } }
    continue
  }
  $monDays = @($DAYS | Where-Object { $_.StartsWith("$monKey-") })
  # the events: heaviest first, two a day at most, then in day and year order
  $monSeen = @{}; $monTop = New-Object Collections.Generic.List[object]
  foreach ($monE in @($MONEV[$monI] | Sort-Object @{ e = { -$_.w } }, @{ e = { $_.k } }, @{ e = { [double]$_.ev['year'] } })) {
    if ($monTop.Count -ge 30) { break }; if ([int]$monSeen[$monE.k] -ge 2) { continue }; $monSeen[$monE.k] = [int]$monSeen[$monE.k] + 1; $monTop.Add($monE)
  }
  $monLead = @($monTop | Select-Object -First 3)
  $monShow = @($monTop | Sort-Object @{ e = { $_.k } }, @{ e = { [double]$_.ev['year'] } })
  $monPpl = New-Object Collections.Generic.List[object]
  foreach ($monD in $monDays) { if ($DAYPPL.ContainsKey($monD)) { foreach ($monR in $DAYPPL[$monD]) { $monPpl.Add([pscustomobject]@{ d = $monD; r = $monR }) } } }
  $monBest = { param($monKind) @($monPpl | Where-Object { $_.r.k -eq $monKind } | Sort-Object @{ e = { $_.r.o.emp.Count * 3 + $(if ($_.r.o.img) { 4 } else { 0 }) }; Descending = $true }, @{ e = { $_.r.y } } | Select-Object -First 12 | Sort-Object @{ e = { $_.d } }, @{ e = { $_.r.y } }) }
  $monBorn = & $monBest 'b'; $monDied = & $monBest 'd'
  $monCrumb = Crumbs @(@('Home', '/'), @('Today in History', '/today-in-history/'), @($monName, $null))
  $monAll = $MONEV[$monI].ToArray(); $monYears = @($monAll | ForEach-Object { [double]$_.ev['year'] } | Sort-Object)
  $sb = New-Object Text.StringBuilder(12000)
  [void]$sb.Append('<main id="main" class="day-page ref-page">' + "`n<div class=`"day-wrap`">`n" + $monCrumb[0] + "`n")
  [void]$sb.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">' + $monName + ' in history</h1><p class="ref-lede">' + $monAll.Count.ToString('N0', $INV) + ' events on the ' + $monDays.Count + ' days of ' + $monName + ', from ' + (MonYear $monYears[0]) + ' to ' + (MonYear $monYears[-1]) + ': the best known of them, the people born and died in the month, its festivals and its songs.</p></header>' + "`n")
  [void]$sb.Append('<section class="day-ppl" aria-labelledby="mon-ev"><h2 class="ref-sec-title" id="mon-ev">The best-known events of ' + $monName + '</h2><ul class="enc-seealso">')
  foreach ($monE in $monShow) { [void]$sb.Append((MonTile ('/today-in-history/' + (DaySlug $monE.k)) $(if ($monE.im) { [string]$monE.im[0] } else { '' }) 'event' ([string]$monE.ev['title']) ((DayLabel $monE.k) + ' ' + (MonYear ([double]$monE.ev['year']))))) }
  [void]$sb.Append("</ul></section>`n")
  $monFest = @($MONNOTE["${monKey}:fest"]); $monSongs = @($MONNOTE["${monKey}:song"])
  if ($monFest.Count -and $monFest[0]) {
    [void]$sb.Append('<section class="day-ppl" aria-labelledby="mon-fest"><h2 class="ref-sec-title" id="mon-fest">Festivals and observances</h2><ul class="enc-seealso">')
    foreach ($monS in $monFest) { if (-not $BY.ContainsKey($monS)) { throw "months.tsv: no entry '$monS' ($monName)" }; $monO = $BY[$monS]; [void]$sb.Append((MonTile ('/encyclopedia/' + $monS) ([string]$monO.img) ([string]$monO.type) ([string]$monO.name) ([EpochBuild.W]::Summary([string](@([EpochBuild.W]::Sentences([string]$monO.desc)) | Select-Object -First 1), 110)))) }
    [void]$sb.Append("</ul></section>`n")
  }
  $monIntl = @($INTL.Keys | Where-Object { $_.StartsWith("$monKey-") } | Sort-Object)
  if ($monIntl.Count) {
    [void]$sb.Append('<section class="day-ppl" aria-labelledby="mon-intl"><h2 class="ref-sec-title" id="mon-intl">International days</h2><ul class="enc-seealso">')
    foreach ($monD in $monIntl) { [void]$sb.Append((MonTile ('/today-in-history/' + (DaySlug $monD)) '' 'idea' ([string]$INTL[$monD]['name']) (DayLabel $monD))) }
    [void]$sb.Append("</ul></section>`n")
  }
  if ($monBorn.Count) { [void]$sb.Append('<section class="day-ppl" aria-labelledby="mon-born"><h2 class="ref-sec-title" id="mon-born">Born in ' + $monName + '</h2><ul class="enc-seealso">' + (($monBorn | ForEach-Object { MonTile ('/encyclopedia/' + $_.r.o.slug) ([string]$_.r.o.img) 'person' ([string]$_.r.o.name) ((DayLabel $_.d) + ' ' + (MonYear $_.r.y)) }) -join '') + "</ul></section>`n") }
  if ($monDied.Count) { [void]$sb.Append('<section class="day-ppl" aria-labelledby="mon-died"><h2 class="ref-sec-title" id="mon-died">Died in ' + $monName + '</h2><ul class="enc-seealso">' + (($monDied | ForEach-Object { MonTile ('/encyclopedia/' + $_.r.o.slug) ([string]$_.r.o.img) 'person' ([string]$_.r.o.name) ((DayLabel $_.d) + ' ' + (MonYear $_.r.y)) }) -join '') + "</ul></section>`n") }
  if ($monSongs.Count -and $monSongs[0]) {
    [void]$sb.Append('<section class="day-ppl" aria-labelledby="mon-songs"><h2 class="ref-sec-title" id="mon-songs">Songs of the month</h2><ul class="enc-seealso">')
    foreach ($monS in $monSongs) { if (-not $MONSONG.ContainsKey($monS)) { throw "months.tsv: no song '$monS' ($monName)" }; $monG = $MONSONG[$monS]; [void]$sb.Append((MonTile ('/songs/' + $monS) '' 'work' ([string]$monG['title']) ((SongYear $monG) + ' · ' + [string]$monG['culture']))) }
    [void]$sb.Append("</ul></section>`n")
  }
  $monP = (($monI + 10) % 12) + 1; $monN = ($monI % 12) + 1
  [void]$sb.Append('<nav class="ref-prevnext" aria-label="Neighbouring months"><a class="prev" rel="prev" href="/today-in-history/' + $MONTHS[$monP - 1].ToLowerInvariant() + '"><span class="lbl">&larr; Previous month</span><span class="nm">' + $MONTHS[$monP - 1] + '</span></a><a class="next" rel="next" href="/today-in-history/' + $MONTHS[$monN - 1].ToLowerInvariant() + '"><span class="lbl">Next month &rarr;</span><span class="nm">' + $MONTHS[$monN - 1] + "</span></a></nav>`n")
  [void]$sb.Append('<section class="day-cal-wrap" aria-label="The days of ' + $monName + '">' + (MonthCal $monI '') + '<p><a class="enc-random-link" href="/today-in-history/">All days of the year &rarr;</a></p></section>' + "`n</div>`n</main>`n")
  $monTitle = "$monName in History: Events, Births, Deaths and Festivals — The Epoch Institute"
  $monDesc = [EpochBuild.W]::Summary("$monName in history: " + ((@($monLead | Sort-Object @{ e = { $_.k } } | ForEach-Object { [string]$_.ev['title'] + ' (' + (DayLabel $_.k) + ' ' + (MonYear ([double]$_.ev['year'])) + ')' })) -join '; ') + '; and the people, festivals and songs of the month.', 155)
  $monOg = Poster ('month-' + $monName.ToLowerInvariant())
  Emit $monPath (Page @{ title = $monTitle; desc = $monDesc; path = $monPath; type = 'website'; img = $(if ($monOg) { $monOg } else { Poster 'default' }); imgW = 1200; imgH = 630; ld = ($monCrumb[1] + ',{"@type":"CollectionPage","name":' + (Js $monTitle) + ',"description":' + (Js $monDesc) + ',"url":' + (Js ($SITE + $monPath)) + '}'); nav = 'today'; body = $sb.ToString() })
}
if (-not $SkipEntries) { Say 'month pages: 12' }

# the day files' version, stamped into the two pages that read them (var DAYS_V = '...')
if (-not $SkipEntries) {
  $DAYSV = [EpochBuild.W]::Sha1($daysAll.ToString()).Substring(0, 10)
  foreach ($f in @("$Repo\index", "$Repo\today-in-history\index", "$Repo\today-card")) {
    $t = [IO.File]::ReadAllText($f, $U8); $t2 = [regex]::Replace($t, "var DAYS_V(\s*)= '[0-9a-f]*'", "var DAYS_V`$1= '$DAYSV'")
    if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged($f, $t2)) { $NWRITE++ }
  }
  Say "day pages: $($DAYS.Count), day pictures: $nDayPics, gold links in day events: $nDayLinks"
} else { Say 'day pages: kept (-SkipEntries)' }

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Profiles (shared-data.js EMPIRES, epoch-stats.js) and shared pieces for the country and century pages
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
$sdText = [IO.File]::ReadAllText("$Repo\shared-data.js", $U8); $i0 = $sdText.IndexOf('const EMPIRES = ') + 16; $i1 = $sdText.IndexOf('];', $i0)
$EMPS = $JSS.DeserializeObject($sdText.Substring($i0, $i1 - $i0 + 1)); $sdText = $null
$EMPURL = @{}; foreach ($em in $EMPS) { $EMPURL[(ProfUrl ([string]$em['name']))] = $em }
# the profiles with a power curve (states and empires): the century powers, the open data, the curve samples
$POLS = @($EMPS | Where-Object { $_['points'] })
# search-profiles.js: the profiles for the header search on the generated pages (they no longer load shared-data.js)
$spb = New-Object Text.StringBuilder
[void]$spb.Append("// Generated by scripts/build-pages.ps1 - the profiles for the header search on pages without shared-data.js.`nconst SEARCH_PROFILES=[`n")
foreach ($em in $EMPS) {
  $nm = [string]$em['name']
  $sub = if ($em['subtype']) { [string]$em['subtype'] } elseif ($em['kind']) { @{ religion = 'Religion'; language = 'Language'; culture = 'Culture'; movement = 'Movement'; ideology = 'Ideology'; work = 'Great work'; life = 'Life'; city = 'City'; battle = 'Battle'; fiction = 'Fiction and art'; myth = 'Myth'; government = 'Form of government' }[[string]$em['kind']] } else {
    $m = [regex]::Match($nm, '\b(Empire|Caliphate|Sultanate|Dynasty|Kingdom|Khaganate|Khanate|Confederation|Shogunate|Commonwealth|Ilkhanate)\b')
    if ($m.Success) { $m.Groups[1].Value.Replace('Ilkhanate', 'Khanate') } else { 'State' }
  }
  [void]$spb.Append('[' + (Js $nm) + ',' + (Js (ProfUrl $nm)) + ',' + (Js $sub) + "],`n")
}
[void]$spb.Append("];`n")
if ([EpochBuild.W]::WriteIfChanged("$Repo\search-profiles.js", $spb.ToString())) { $NWRITE++ }
# scripts/song-links.js (SONG_LINKS {profile: [[song slug, title, year]]}): the songs whose people, places or events name a
# profile, oldest first; generator.html shows them as "Songs in history" chips after the profile's legacy or impact
# section, so regenerate the profiles after the file changes
$songPL = [ordered]@{}; $songPN = @{}; foreach ($em in $EMPS) { $songPN[[string]$em['name']] = 1 }
foreach ($sg in ($SONGS | Sort-Object { [int]$_['year'] })) {
  foreach ($songN in (@($sg['people']) + @($sg['places']) + @($sg['events']))) {
    $songN = ([string]$songN).Trim(); if (-not $songPN.ContainsKey($songN)) { continue }
    if (-not $songPL.Contains($songN)) { $songPL[$songN] = New-Object Collections.Generic.List[string] }
    $songIt = '[' + (Js ([string]$sg['slug'])) + ',' + (Js ([string]$sg['title'])) + ',' + (Js (SongYear $sg)) + ']'
    if (-not $songPL[$songN].Contains($songIt)) { $songPL[$songN].Add($songIt) }
  }
}
$songLkJs = "// scripts/song-links.js - written by scripts/build-pages.ps1. Do not edit. Read by generator.html: the songs of each profile.`nvar SONG_LINKS = {`n" + (($songPL.Keys | Sort-Object | ForEach-Object { (Js $_) + ':[' + ($songPL[$_] -join ',') + ']' }) -join ",`n") + "`n};`n"
if ([EpochBuild.W]::WriteIfChanged("$Repo\scripts\song-links.js", $songLkJs)) { $NWRITE++ }
Say "song-links.js: $($songPL.Count) profiles with songs"
$STATS = @{}; foreach ($m in [regex]::Matches([IO.File]::ReadAllText("$Repo\epoch-stats.js", $U8), "(?m)^\s*'((?:[^'\\]|\\.)*)':\s*\{\s*rank:(\d+),\s*overall:([\d.]+)")) { $STATS[($m.Groups[1].Value -replace "\\'", "'")] = @([int]$m.Groups[2].Value, [double]$m.Groups[3].Value) }
$LOGO = @{}; foreach ($f in Get-ChildItem "$Repo\logos\thumbs" -Filter *.png) { $LOGO[$f.BaseName] = 1 }
# data/meanwhile.json: "Meanwhile in the world" (meanwhile.js, loaded by enc-page.js when a page's .meanwhile section nears
# the screen): every profile [name, address, region, first year, last year (living: this year), weight 0-10 (the
# radar stats' overall mark; 4 for kinds without), 1 when it has an emblem] and the years that have a page (y)
$mwRows = New-Object Collections.Generic.List[string]
foreach ($em in $EMPS) {
  $mwN = [string]$em['name']; $mwPts = $em['points']
  if ($em['span']) { continue }   # a life whose years are a tradition (Moses, Abraham, Laozi) is not "alive in" a year
  if ($mwPts -and @($mwPts).Count) { $mwA = [int][double]@($mwPts)[0][0]; $mwB = [int][double]@($mwPts)[@($mwPts).Count - 1][0] }
  else { $mwA = [int]$em['start']; $mwB = $(if ($null -eq $em['end']) { $YEAR } else { [int]$em['end'] }) }
  $mwW = $(if ($STATS.ContainsKey($mwN)) { [Math]::Round([double]$STATS[$mwN][1], 1) } else { 4 })
  $mwR = Js ([string]$em['region'])
  $mwRows.Add('[' + (Js $mwN) + ',' + (Js (ProfUrl $mwN)) + ',' + $mwR + ',' + $mwA + ',' + $mwB + ',' + $mwW.ToString([Globalization.CultureInfo]::InvariantCulture) + ',' + $(if ($LOGO.ContainsKey($mwN)) { 1 } else { 0 }) + ']')
}
$mwJson = '{"p":[' + ($mwRows -join ",`n") + '],"y":[' + ($YEARLIST -join ',') + ']}'
if ([EpochBuild.W]::WriteIfChanged("$Repo\data\meanwhile.json", $mwJson)) { $NWRITE++ }
$MW_V = [EpochBuild.W]::Sha1($mwJson).Substring(0, 8)
Say "meanwhile.json: $($mwRows.Count) profiles"
# data/compare/<slug>.json (/compare, Nov 2026): each profile's takeaways, "Did you know?", key events and facts box, so the
# page fetches only the two it shows ({t, dyk, ev: [[year text, text]], f: {fact: value}}); COMPARE_V stamped into /compare
$CMPFACT = @{}
foreach ($l in [IO.File]::ReadAllLines("$Repo\empire-facts.js", $U8)) {
  $m = [regex]::Match($l, '^\s+"((?:[^"\\]|\\.)*)": (\{.*\}),?\s*$'); if (-not $m.Success) { continue }
  $CMPFACT[[regex]::Unescape($m.Groups[1].Value)] = $JSS.DeserializeObject([EpochBuild.W]::QuoteKeys($m.Groups[2].Value))
}
New-Item -ItemType Directory -Force "$Repo\data\compare" | Out-Null
$cmpAll = New-Object Text.StringBuilder; $cmpN = 0
foreach ($em in $EMPS) {
  $cn = [string]$em['name']; $g = $GLANCE[$cn]; $fx = $CMPFACT[$cn]
  $cj = '{"t":[' + $(if ($g) { ((@($g['t']) | ForEach-Object { Js ([string]$_) }) -join ',') } else { '' }) + '],"dyk":' + $(if ($g -and $g['dyk']) { Js ([string]$g['dyk']) } else { 'null' }) +
    ',"ev":[' + $(if ($g) { ((@($g['ev']) | ForEach-Object { '[' + (Js ([string]$_[0])) + ',' + (Js ([string]$_[1])) + ']' }) -join ',') } else { '' }) + ']' +
    ',"f":{' + $(if ($fx) { ((@($fx.Keys) | ForEach-Object { (Js ([string]$_)) + ':' + (Js ([string]$fx[$_])) }) -join ',') } else { '' }) + '}}' + "`n"
  if ([EpochBuild.W]::WriteIfChanged("$Repo\data\compare\" + [EpochBuild.W]::ToSlug($cn) + '.json', $cj)) { $NWRITE++ }
  [void]$cmpAll.Append($cj); $cmpN++
}
$COMPARE_V = [EpochBuild.W]::Sha1($cmpAll.ToString()).Substring(0, 8)
$t = [IO.File]::ReadAllText("$Repo\compare", $U8); $t2 = [regex]::Replace($t, "var COMPARE_V = '[^']*'", "var COMPARE_V = '$COMPARE_V'"); if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\compare", $t2)) { $NWRITE++ }
Say "compare: $cmpN profiles"
function PeakYear($em) { $best = -1; $yr = $null; foreach ($pt in $em['points']) { if ([double]$pt[1] -gt $best) { $best = [double]$pt[1]; $yr = [double]$pt[0] } }; return $yr }
function PowerAt($em, [double]$y) {   # the profile's power curve (0-10, scaled to its own peak) at year y; 0 outside its years
  $pts = $em['points']; if ($y -lt [double]$pts[0][0] -or $y -gt [double]$pts[-1][0]) { return 0 }
  for ($i = 1; $i -lt $pts.Count; $i++) { $x1 = [double]$pts[$i][0]; if ($y -le $x1) { $x0 = [double]$pts[$i - 1][0]; $v0 = [double]$pts[$i - 1][1]; $v1 = [double]$pts[$i][1]; if ($x1 -eq $x0) { return $v1 }; return $v0 + ($v1 - $v0) * ($y - $x0) / ($x1 - $x0) } }
  return [double]$pts[-1][1]
}
# weight as a great power of a century: military, territorial, economic and historical weight (epoch-stats.js), times
# the share of the century it existed, times its strength then (its curve is scaled to its own peak, so this counts less)
$MIGHT = @{}
foreach ($m in [regex]::Matches([IO.File]::ReadAllText("$Repo\epoch-stats.js", $U8), "(?m)^\s*'((?:[^'\\]|\\.)*)':\s*\{\s*rank:\d+,\s*overall:[\d.]+,\s*tags:\[[^\]]*\],\s*stats:\{([^}]*)\}")) {
  $kv = @{}; foreach ($p in [regex]::Matches($m.Groups[2].Value, '(\w+):([\d.]+)')) { $kv[$p.Groups[1].Value] = [double]$p.Groups[2].Value }
  $MIGHT[($m.Groups[1].Value -replace "\\'", "'")] = ([double]$kv['militaryPower'] + [double]$kv['territorialReach'] + [double]$kv['economicStrength'] + [double]$kv['historicalInfluence']) / 4
}
function CenturyWeight($em, $rg) {
  $sum = 0; $alive = 0; for ($k = 0; $k -lt 10; $k++) { $v = PowerAt $em ($rg[0] + 5 + $k * 10); $sum += $v; if ($v -gt 0) { $alive++ } }
  if (-not $alive) { return 0 }
  $mg = if ($MIGHT.ContainsKey([string]$em['name'])) { $MIGHT[[string]$em['name']] } else { 4 }
  return $mg * ($alive / 10) * (0.35 + 0.65 * ($sum / $alive) / 10)
}
function LogoImg([string]$name, [int]$size) {
  if ($LOGO.ContainsKey($name)) { return '<img class="pcard-logo" src="/logos/thumbs/' + [Uri]::EscapeDataString($name) + '.png" alt="" width="' + $size + '" height="' + $size + '" loading="lazy">' }
  return '<span class="pcard-logo pcard-mono" aria-hidden="true">' + (Hx $name.Substring(0, 1)) + '</span>'
}
function ProfCard([string]$url, [string]$name, [string]$years, [string]$sub) {   # sub: HTML
  $em = $EMPURL[$url]; $logoName = if ($em) { [string]$em['name'] } else { $name }
  return '<li><a class="pcard" href="' + $url + '">' + (LogoImg $logoName 52) + '<span class="pcard-b"><span class="pcard-n">' + (Hx $name) + '</span><span class="pcard-y">' + (Hx $years) + '</span>' + $(if ($sub) { '<span class="pcard-s">' + $sub + '</span>' } else { '' }) + '</span></a></li>'
}
function EntTile($o) {   # an encyclopedia entry as a picture tile (as "See also" on entry pages)
  '<li><a href="/encyclopedia/' + $o.slug + '">' + $(if ($o.img) { '<img src="' + (ThumbOf $o.img) + '" alt="" loading="lazy" width="44" height="44">' } else { (PhSpan $o) }) + '<span><span class="nm">' + (Hx $o.name) + '</span><span class="tp">' + (Hx ((TypeLine $o) + $(if ($o.dates -and -not $o.conflict) { ' · ' + $o.dates } else { '' }))) + '</span></span></a></li>'
}
$ESCORE = @{}; foreach ($e in $ENT) { $stMent = if ($ESM -and $ESM[$e.slug]) { [int]$ESM[$e.slug][0] } else { 0 }; $ESCORE[$e.slug] = $e.emp.Count * 3 + [Math]::Min($stMent, 30) + $(if ($e.img) { 4 } else { 0 }) }
function TopEntries($list, [int]$take) { @($list | Sort-Object @{ e = { $ESCORE[$_.slug] }; Descending = $true }, @{ e = { $_.i } } | Select-Object -First $take) }
function StateItem($n) { '<li><a href="' + (StateUrl $n) + '">' + (Hx ([string]$n['n'])) + ' <span>' + (Hx (Span $n)) + '</span></a></li>' }
function ProseList($names) { $a = @($names); if ($a.Count -le 1) { return ($a -join '') }; return (($a[0..($a.Count - 2)]) -join ', ') + ' and ' + $a[-1] }

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Country histories: /countries/<slug>, /countries/
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
Say 'country pages'
$cnames = @($CPAGE.Keys | Sort-Object @{ e = { $_.Length }; Descending = $true })
$crx = New-Object Text.RegularExpressions.Regex(('\b(' + (($cnames | ForEach-Object { [regex]::Escape($_) }) -join '|') + ')\b'), 'CultureInvariant')
$CTENT = @{}   # country -> entries whose description names it
foreach ($e in $ENT) {
  if (-not $e.desc) { continue }; $seenC = @{}
  foreach ($mm in $crx.Matches($e.desc)) { $cn = $mm.Value; if ($seenC.ContainsKey($cn)) { continue }; $seenC[$cn] = 1; if (-not $CTENT.ContainsKey($cn)) { $CTENT[$cn] = New-Object System.Collections.Generic.List[object] }; $CTENT[$cn].Add($e) }
}
$RULEREL = @('part-of', 'province-of', 'colony-of', 'conquered-by', 'vassal-of', 'tributary-to', 'protectorate-of')
$CINFO = @{}   # country -> summary for the index, the home page and the hub
foreach ($m in @($CPAGE.Keys | Sort-Object)) {
  $slug = $CPAGE[$m]; $path = '/countries/' + $slug
  $CLIST = @($CSTATES[$m] | Sort-Object @{ e = { if ($null -eq $_['s']) { 1e9 } else { [double]$_['s'] } } }, @{ e = { [string]$_['n'] } })
  $here = @{}; foreach ($n in $CLIST) { $here[[string]$n['id']] = 1 }
  $profs = @($CLIST | Where-Object { $_['p'] })
  $ruledN = @{}; $ruledF = @{}
  foreach ($n in $CLIST) {
    foreach ($lk in $ADJ[[string]$n['id']]) {
      $t = [string]$lk['t']; if ([string]$lk['s'] -ne [string]$n['id'] -or $RULEREL -notcontains [string]$lk['r'] -or $here.ContainsKey($t) -or -not $NODE[$t]['p']) { continue }
      $ruledN[$t] = 1 + [int]$ruledN[$t]; $f = if ($null -ne $lk['f']) { [double]$lk['f'] } elseif ($null -ne $NODE[$t]['s']) { [double]$NODE[$t]['s'] } else { 0 }
      if (-not $ruledF.ContainsKey($t) -or $f -lt $ruledF[$t]) { $ruledF[$t] = $f }
    }
  }
  $ruled = @($ruledN.Keys | Sort-Object @{ e = { $ruledF[$_] } }, @{ e = { $_ } })
  $dated = @($CLIST | Where-Object { $null -ne $_['s'] }); $first = $dated[0]; $living = @($CLIST | Where-Object { $null -eq $_['e'] })
  $named = @($living | Where-Object { ([string]$_['n']) -match ('\b' + [regex]::Escape($m) + '\b') })   # the present-day state, when one carries the name
  if ($named.Count) { $living = @($living | Where-Object { $named -notcontains $_ }) + @($named[-1]) }
  $ct = $CTRY[$m]; $cont = if ($ct) { [string]$ct['ct'] } else { '' }
  $CINFO[$m] = @{ slug = $slug; n = $CLIST.Count; p = $profs.Count; cont = $cont; first = $first; lp = $(if ($ct) { $ct['lp'] } else { $null }) }
  # map: the country's main outline, widened to the states placed around it
  # map: a globe turned to the country (its label point at the middle), drawn close: the country's main outline, widened
  # to the states placed around it; the land, the meridians and parallels are the page's own, cut to the view
  $mapHtml = ''
  if ($ct) {
    # the atlas's own box for the country (?c=): on the Equal Earth plane, as before
    $pbb = @([double]$ct['bb'][0], [double]$ct['bb'][1], [double]$ct['bb'][2], [double]$ct['bb'][3]); $pmx = [Math]::Max($pbb[2] - $pbb[0], $pbb[3] - $pbb[1])
    $pbox = New-Object System.Collections.Generic.List[object]; $pbox.Add(@($pbb[0], $pbb[1])); $pbox.Add(@($pbb[2], $pbb[3]))
    foreach ($cn in $CLIST) { $p = $STATEXY[[string]$cn['id']]; if (-not $p -or $p[2]) { continue }; if ($p[0] -ge $pbb[0] - $pmx * 0.5 -and $p[0] -le $pbb[2] + $pmx * 0.5 -and $p[1] -ge $pbb[1] - $pmx * 0.5 -and $p[1] -le $pbb[3] + $pmx * 0.5) { $pbox.Add($p) } }
    $CINFO[$m]['view'] = FitView $pbox 16 1.5 0.08
    $clab = @([double]$ct['lab'][0], [double]$ct['lab'][1]); $cR = 159.155   # a radian is 159 units: the scale of the old plane at its middle
    $hiAll = $CRING[[string]$ct['n']]; $hiLL = New-Object 'System.Collections.Generic.List[double[]]'; $mainLL = New-Object 'System.Collections.Generic.List[double[]]'
    $bb = @([double]$ct['bb'][0], [double]$ct['bb'][1], [double]$ct['bb'][2], [double]$ct['bb'][3])
    for ($hi = 0; $hi -lt $hiAll[0].Count; $hi++) { $hll = [EpochGeo.G]::ToLL($hiAll[0][$hi]); $hiLL.Add($hll); $hb = $hiAll[1][$hi]; if ($hb[0] -ge $bb[0] - 0.01 -and $hb[1] -ge $bb[1] - 0.01 -and $hb[2] -le $bb[2] + 0.01 -and $hb[3] -le $bb[3] + 0.01) { $mainLL.Add($hll) } }
    $box = New-Object System.Collections.Generic.List[object]
    foreach ($mr in [EpochGeo.G]::OrthoRings($mainLL, $clab[0], $clab[1], $cR, 500, 500)) { $mb = [EpochGeo.G]::Bbox($mr); $box.Add(@($mb[0], $mb[1])); $box.Add(@($mb[2], $mb[3])) }
    if (-not $box.Count) { $box.Add(@(495.0, 495.0)); $box.Add(@(505.0, 505.0)) }
    $b0 = FitView $box 1 1 0; $mx = [Math]::Max($b0[2], $b0[3]); $bb = @($b0[0], $b0[1], ($b0[0] + $b0[2]), ($b0[1] + $b0[3]))
    $pts = New-Object System.Collections.Generic.List[object]; $pp = New-Object System.Collections.Generic.List[object]; $nAp = 0
    foreach ($cn in $CLIST) {
      $cq = $STATEXY[[string]$cn['id']]; if (-not $cq -or $cq[2]) { $nAp++; continue }
      $cll = $STATELL[[string]$cn['id']]; $cp = [EpochGeo.G]::OnGlobe($cll[0], $cll[1], $clab[0], $clab[1], $cR, 500, 500); if ($cp[3] -le 0.05) { continue }
      $pts.Add($cp); if ($cn['p']) { $pp.Add($cp) }
      if ($cp[0] -ge $bb[0] - $mx * 0.5 -and $cp[0] -le $bb[2] + $mx * 0.5 -and $cp[1] -ge $bb[1] - $mx * 0.5 -and $cp[1] -le $bb[3] + $mx * 0.5) { $box.Add($cp) }
    }
    $gview = FitView $box 16 1.5 0.08
    $clip = [double[]]@(($gview[0] - $gview[2] * 0.03), ($gview[1] - $gview[3] * 0.03), ($gview[0] + $gview[2] * 1.03), ($gview[1] + $gview[3] * 1.03))
    $gstep = if ($gview[2] -gt 150) { 30 } elseif ($gview[2] -gt 45) { 10 } else { 5 }
    $cbg = '<circle class="map-sphere" cx="5000" cy="5000" r="' + (Fx $cR) + '"/><path class="map-grat" d="' + [EpochGeo.G]::GlobeGraticule($gstep, $clab[0], $clab[1], $cR, 500, 500, 0, $clip, 10) + '"/>' +
      '<path class="map-land" d="' + [EpochGeo.G]::GlobeLand($RINGSLL, $clab[0], $clab[1], $cR, 500, 500, ($gview[2] / 700), 0, $clip, 10) + '"/>' +
      '<path class="map-land-hi" d="' + [EpochGeo.G]::GlobeLand($hiLL, $clab[0], $clab[1], $cR, 500, 500, ($gview[2] / 700), 0, $clip, 10) + '"/>'
    $cin = (DotPath 'map-dot-bg' $pts) + (DotPath 'map-dot-s' $pts) + (DotPath 'map-dot-p' $pp)
    $mapSvg = '<svg class="map map-cty" viewBox="' + (Fx $gview[0]) + ' ' + (Fx $gview[1]) + ' ' + (Fx $gview[2]) + ' ' + (Fx $gview[3]) + '" data-globe="' + (Fd $clab[0]) + ',' + (Fd $clab[1]) + ',' + (Fx $cR) + '" role="img" aria-label="' + (Hx "Globe turned to $(TheCountry $m): its states, with $(TheCountry $m) highlighted") + '">' + $cbg + $cin + '</svg>'
    $mapHtml = '<figure class="cty-map">' + $mapSvg +
      '<figcaption><span class="map-key"><i class="k-p"></i>Profile</span><span class="map-key"><i class="k-s"></i>State (capital or seat)</span>' + $(if ($nAp) { '<span>' + $nAp + ' without a known seat not shown</span>' } else { '' }) + '<span class="cty-here">What was here? Tap or click the map to see the states seated near that spot.</span><a href="/atlas?c=' + $slug + '">Open in the atlas &rarr;</a></figcaption></figure>'
  }
  $crumb = Crumbs @(@('Home', '/'), @('Countries', '/countries/'), @($m, $null))
  $sb = New-Object Text.StringBuilder(60000)
  [void]$sb.Append('<main id="main" class="cty-page ref-page">' + "`n<div class=`"cty-wrap`">`n" + $crumb[0] + "`n")
  $lede = $CLIST.Count.ToString('N0') + ' recorded states lay in what is now ' + (Hx (TheCountry $m)) + $(if ($first) { ', from ' + (Hx (StateThe $first)) + ' (' + (Hx (Yr $first['s'])) + ')' } else { '' }) +
    $(if ($living.Count) { ' to ' + (Hx (StateThe $living[-1])) } else { '' }) + '. ' + $(if ($profs.Count) { $profs.Count.ToString() + ' of them ' + $(if ($profs.Count -eq 1) { 'has' } else { 'have' }) + ' a full profile' + $(if ($ruled.Count) { ', and ' + $ruled.Count + ' outside ' + $(if ($ruled.Count -eq 1) { 'power' } else { 'powers' }) + ' ruled here' } else { '' }) + '.' } elseif ($ruled.Count) { $ruled.Count.ToString() + ' outside ' + $(if ($ruled.Count -eq 1) { 'power' } else { 'powers' }) + ' ruled here.' } else { '' })
  [void]$sb.Append('<header class="ref-head cty-head"><p class="cty-kicker">Country history' + $(if ($cont) { ' · ' + (Hx $cont) } else { '' }) + '</p><h1 class="research-title">History of ' + (Hx (TheCountry $m)) + '</h1><p class="ref-lede">' + $lede + "</p></header>`n")
  [void]$sb.Append($mapHtml + "`n")
  if ($profs.Count) { [void]$sb.Append('<section><h2 class="ref-sec-title">Profiles</h2><ul class="pcards">' + (($profs | ForEach-Object { ProfCard ([string]$_['p']) ([string]$_['n']) (Span $_) $(if ([string]$_['t'] -and [string]$_['t'] -ne 'other') { Hx (TypeLabel $_['t']) } else { '' }) }) -join '') + "</ul></section>`n") }
  if ($ruled.Count) { [void]$sb.Append('<section><h2 class="ref-sec-title">Empires that ruled here</h2><ul class="pcards">' + (($ruled | Select-Object -First 16 | ForEach-Object { $o = $NODE[$_]; ProfCard ([string]$o['p']) ([string]$o['n']) (Span $o) ($ruledN[$_].ToString() + ' state' + $(if ($ruledN[$_] -eq 1) { '' } else { 's' }) + ' here') }) -join '') + "</ul></section>`n") }
  # timeline on one scale, grouped by the century of founding
  $t0 = if ($first) { [Math]::Floor([double]$first['s'] / 100) * 100 } else { 0 }; $t1 = $YEAR; $tw = [Math]::Max(1, $t1 - $t0)
  [void]$sb.Append('<section><h2 class="ref-sec-title">Timeline</h2><p class="cty-scale" aria-hidden="true"><span>' + (Hx (Yr $t0)) + '</span><span>' + (Hx (Yr ([Math]::Round(($t0 + $t1) / 2 / 100) * 100))) + '</span><span>' + $t1 + "</span></p>`n")
  $cur = $null
  foreach ($n in $CLIST) {
    $c = if ($null -eq $n['s']) { 'Undated' } else { CentOf $n['s'] }
    if ($c -ne $cur) { if ($cur) { [void]$sb.Append('</ol>') }; [void]$sb.Append('<h3 class="cty-cent">' + $(if ($c -eq 'Undated') { 'Undated' } else { CentLink $c (CentTitle $c) }) + '</h3><ol class="cty-tl">'); $cur = $c }
    $bar = ''
    if ($null -ne $n['s']) { $a = [Math]::Max($t0, [double]$n['s']); $b = if ($null -eq $n['e']) { $t1 } else { [Math]::Min($t1, [double]$n['e']) }; $bar = '<span class="cty-track" aria-hidden="true"><span class="cty-bar' + $(if ($n['p']) { ' is-prof' } else { '' }) + '" style="left:' + (($a - $t0) / $tw * 100).ToString('0.0', $INV) + '%;width:' + ([Math]::Max(0.6, ($b - $a) / $tw * 100)).ToString('0.0', $INV) + '%"></span></span>' }
    [void]$sb.Append('<li><a href="' + (StateUrl $n) + '"><span class="cty-n">' + (Hx ([string]$n['n'])) + '</span><span class="cty-y">' + (Hx (Span $n)) + ' · ' + $(if ($n['p']) { 'profile' } else { Hx (TypeLabel $n['t']) }) + '</span></a>' + $bar + '</li>')
  }
  [void]$sb.Append("</ol></section>`n")
  $ents = if ($CTENT.ContainsKey($m)) { TopEntries $CTENT[$m] 12 } else { @() }
  if ($ents.Count) { [void]$sb.Append('<section><h2 class="ref-sec-title">In the encyclopedia</h2><ul class="enc-seealso">' + (($ents | ForEach-Object { EntTile $_ }) -join '') + "</ul></section>`n") }
  if ($BORNCTY.ContainsKey($slug)) { $bornL = $BORNCTY[$slug]; [void]$sb.Append('<section><h2 class="ref-sec-title">Born here <span class="n">' + $bornL.Count.ToString('N0', $INV) + '</span></h2><p class="cty-note">People of the encyclopedia born in what is now ' + (Hx (TheCountry $m)) + ', the best known first; birthplaces as Wikidata records them.</p><ul class="enc-seealso">' + ((TopEntries $bornL 12 | ForEach-Object { EntTile $_ }) -join '') + "</ul></section>`n") }
  if ($SOCCTY.ContainsKey($m)) { [void]$sb.Append('<section><h2 class="ref-sec-title">Social ladders</h2><p class="cty-note">How societies here ranked their people, from the ruler to the enslaved:</p><ul class="cty-chips">' + (($SOCCTY[$m].ToArray() | Sort-Object { $_[2] } | ForEach-Object { '<li><a href="/societies/' + $_[0] + '">' + (Hx ([string]$_[1])) + '</a></li>' }) -join '') + "</ul></section>`n") }
  if ($SONGCTY.ContainsKey($m)) { [void]$sb.Append('<section><h2 class="ref-sec-title">Songs from here</h2><ul class="cty-chips">' + (($SONGCTY[$m].ToArray() | ForEach-Object { '<li><a href="/songs/' + $_['slug'] + '">' + (Hx ([string]$_['title'])) + ' <span>' + (Hx (SongYear $_)) + '</span></a></li>' }) -join '') + "</ul></section>`n") }
  $nb = @{}; foreach ($n in $CLIST) { foreach ($o in @($n['mo'])) { $o = [string]$o; if ($o -and $o -ne $m -and $CPAGE.ContainsKey($o)) { $nb[$o] = 1 + [int]$nb[$o] } } }
  $nbs = @($nb.Keys | Sort-Object @{ e = { $nb[$_] }; Descending = $true }, @{ e = { $_ } } | Select-Object -First 12)
  if ($nbs.Count) { [void]$sb.Append('<section><h2 class="ref-sec-title">Shared histories</h2><p class="cty-note">States that also lay in other present-day countries:</p><ul class="cty-chips">' + (($nbs | ForEach-Object { '<li><a href="/countries/' + $CPAGE[$_] + '">' + (Hx $_) + ' <span>' + $nb[$_] + '</span></a></li>' }) -join '') + "</ul></section>`n") }
  $rgs = @($CLIST | Where-Object { $_['rg'] } | Group-Object { [string]$_['rg'] } | Sort-Object Count -Descending | Select-Object -First 2)
  [void]$sb.Append('<p class="enc-article-foot">' + (($rgs | ForEach-Object { '<a class="enc-random-link" href="/state/browse/' + $_.Name + '">States of ' + (Hx (RegionLabel $_.Name)) + ' &rarr;</a>' }) -join ' ') + ' <a class="enc-random-link" href="/countries/">All country histories &rarr;</a></p>' + "`n")
  [void]$sb.Append((CiteBox "History of $(TheCountry $m)" ($SITE + $path) 'The Epoch Institute States Register') + "`n</div>`n</main>`n")
  $title = "History of $(TheCountry $m)`: $($CLIST.Count) Historical States — The Epoch Institute"
  $desc = [EpochBuild.W]::Summary("$($CLIST.Count) states that rose and fell in what is now $(TheCountry $m)" + $(if ($first) { ", from $([string]$first['n']) ($(Yr $first['s']))" } else { '' }) + ' to today: a timeline, a map, the empires that ruled here, and profiles.', 155)
  $ld = $crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js ($SITE + $path)) + ',"about":{"@type":"Country","name":' + (Js $m) + '},"isPartOf":{"@type":"WebSite","name":"The Epoch Institute","url":"' + $SITE + '/"}}'
  $ogC = '/images/og/country-' + $slug + '.jpg'
  Emit $path (Page @{ title = $title; desc = $desc; path = $path; type = 'website'; img = $(if (Test-Path (Join-Path $Repo ($ogC.TrimStart('/') -replace '/', '\'))) { $ogC }); imgW = 1200; imgH = 630; ld = $ld; nav = 'countries'; body = $sb.ToString() })
}
# index: a bubble map and the countries by continent
$CONTS = @('Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania')
$bub = New-Object Text.StringBuilder
foreach ($m in @($CINFO.Keys | Sort-Object @{ e = { $CINFO[$_].n }; Descending = $true })) {
  $ci = $CINFO[$m]; if (-not $ci.lp) { continue }; $r = (2.2 + [Math]::Sqrt($ci.n) * 0.85) * 20; $bll = [EpochGeo.G]::Inv([double]$ci.lp[0], [double]$ci.lp[1]); $bxy = W2XY $bll[0] $bll[1]
  [void]$bub.Append('<a href="/countries/' + $ci.slug + '"><circle cx="' + (Fx $bxy[0]) + '" cy="' + (Fx $bxy[1]) + '" r="' + [Math]::Round($r) + '"><title>' + (Hx $m) + ': ' + $ci.n + ' states</title></circle></a>')
}
$crumb = Crumbs @(@('Home', '/'), @('Countries', $null))
$sb = New-Object Text.StringBuilder(40000)
[void]$sb.Append('<main id="main" class="cty-page ref-page">' + "`n<div class=`"cty-wrap`">`n" + $crumb[0] + "`n")
[void]$sb.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Country Histories</h1><p class="ref-lede">The history of ' + $CPAGE.Count + ' present-day countries, told through the states that lay on their soil: kingdoms, empires, sultanates, republics and colonies, from the first cities to today. The larger the circle, the more states.</p></header>' + "`n")
[void]$sb.Append('<figure class="cty-bubbles">' + (MapWorld ('<g class="map-bub">' + $bub.ToString() + '</g>') 'The world as two globes: the number of historical states in each present-day country' '') + "</figure>`n")
foreach ($cont in $CONTS + @('')) {
  $lst = @($CINFO.Keys | Where-Object { $(if ($cont) { $CINFO[$_].cont -eq $cont } else { $CONTS -notcontains $CINFO[$_].cont }) } | Sort-Object)
  if (-not $lst.Count) { continue }
  [void]$sb.Append('<section class="ref-group"><h2>' + $(if ($cont) { Hx $cont } else { 'Elsewhere' }) + ' <span class="n">' + $lst.Count + '</span></h2><ul class="ref-cent-list">' + (($lst | ForEach-Object { '<li><a href="/countries/' + $CINFO[$_].slug + '">' + (Hx $_) + ' <span>' + $CINFO[$_].n + '</span></a></li>' }) -join '') + "</ul></section>`n")
}
[void]$sb.Append("</div>`n</main>`n")
$title = 'Country Histories: ' + $CPAGE.Count + ' Countries Through Time — The Epoch Institute'
$desc = [EpochBuild.W]::Summary("The history of $($CPAGE.Count) present-day countries through the states that lay on their soil, from the first cities to today, with maps and timelines.", 155)
Emit '/countries/' (Page @{ title = $title; desc = $desc; path = '/countries/'; type = 'website'; img = (Poster 'page-countries'); imgW = 1200; imgH = 630; ld = ($crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js "$SITE/countries/") + '}'); nav = 'countries'; body = $sb.ToString() })
Say "country pages: $($CPAGE.Count)"

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Test yourself (test-yourself.js) on the century and path pages: up to five questions built only from what the page
# shows, as the Teachers' corner worksheets are (their helpers WsShuffle, WsSpread, WsItem and WsSteps are defined
# here, before both). The profiles carry their own, written by generator.html. A page gets the section with three.
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
function WsShuffle($items, [string]$seed) {   # the same order on every build, never the order of the answer
  $a = @($items); if ($a.Count -lt 2) { return $a }
  $rnd = New-Object Random ([Convert]::ToInt32(([EpochBuild.W]::Sha1($seed)).Substring(0, 7), 16))
  for ($i = $a.Count - 1; $i -gt 0; $i--) { $j = $rnd.Next($i + 1); $t = $a[$i]; $a[$i] = $a[$j]; $a[$j] = $t }
  $same = $true; for ($i = 0; $i -lt $a.Count; $i++) { if (-not [object]::ReferenceEquals($a[$i], @($items)[$i])) { $same = $false; break } }
  if ($same) { $a = @($a[1..($a.Count - 1)]) + @($a[0]) }
  return $a
}
# items with a first year, in their order of priority: up to max of them, no two within gap years of each other
function WsSpread($items, [int]$max, [int]$gap) {
  $out = New-Object Collections.Generic.List[object]
  foreach ($it in $items) { if ($null -eq $it.y) { continue }; $ok = $true; foreach ($o in $out) { if ([Math]::Abs($o.y - $it.y) -lt $gap) { $ok = $false; break } }; if ($ok) { $out.Add($it); if ($out.Count -ge $max) { break } } }
  return @($out | Sort-Object { $_.y })
}
# an encyclopedia entry as a worksheet item: a person's birth (a lifespan only), an event's or a work's first year
function WsItem($e, [string]$name) {
  $o = [pscustomobject]@{ name = $(if ($name) { $name } else { $e.name }); slug = $e.slug; e = $e; y = $null; life = $false; dates = [string]$e.dates; kind = ''; href = '/encyclopedia/' + $e.slug }
  if ($e.type -eq 'person') { $o.kind = 'person'; if ([EpochBuild.W]::Range($e.dates)) { $o.life = $true; $sp = [EpochBuild.W]::Span($e.dates); if ($sp) { $o.y = $sp[0] } } }
  elseif ($e.type -eq 'event' -or $e.type -eq 'work' -or $e.conflict) { $o.kind = 'event'; $sp = [EpochBuild.W]::Span($e.dates); if ($sp -and $e.dates -notmatch 'centur') { $o.y = $sp[0] } }
  elseif ($e.type -eq 'polity') { $o.kind = 'state'; $sp = [EpochBuild.W]::Span($e.dates); if ($sp -and $e.dates -notmatch 'centur') { $o.y = $sp[0] } }
  return $o
}
# a path's stops as items (an entry's dates, a profile's first year), with their number, reason and address
function WsSteps($p) {
  $steps = New-Object Collections.Generic.List[object]; $k = 0
  foreach ($st in @($p['steps'])) {
    $k++; $h = [string]$st['href']; $it = $null
    if ($h -match '^/encyclopedia/(.+)$' -and $BY.ContainsKey($Matches[1])) { $it = WsItem $BY[$Matches[1]] ([string]$st['name']) }
    elseif ($EMPURL.ContainsKey($h) -and $EMPURL[$h]['points']) { $em = $EMPURL[$h]; $pts0 = $em['points']; $it = [pscustomobject]@{ name = [string]$st['name']; slug = ''; e = $null; y = [int][double]$pts0[0][0]; life = $false; dates = (Yr $pts0[0][0]) + ' – ' + (Yr $pts0[-1][0]); kind = 'state'; href = $h } }
    else { $it = [pscustomobject]@{ name = [string]$st['name']; slug = ''; e = $null; y = $null; life = $false; dates = ''; kind = ''; href = $h } }
    $it | Add-Member n $k; $it | Add-Member why ([string]$st['why']); $steps.Add($it)
  }
  return , $steps
}
# a seeded order that may also keep the given one (WsShuffle never does: two options would always swap)
function TyShuffle($items, [string]$seed) {
  $a = @($items); $rnd = New-Object Random ([Convert]::ToInt32(([EpochBuild.W]::Sha1($seed)).Substring(0, 7), 16))
  for ($i = $a.Count - 1; $i -gt 0; $i--) { $j = $rnd.Next($i + 1); $t = $a[$i]; $a[$i] = $a[$j]; $a[$j] = $t }
  return $a
}
function TyQ([string]$p, [string]$q, [string]$ans, $wrong, [string]$w, [string]$l, [string]$seed) {   # one question
  $opts = [string[]]@(TyShuffle (@($ans) + @($wrong)) $seed)
  [pscustomobject]@{ p = $p; q = $q; o = $opts; a = [array]::IndexOf($opts, $ans); w = $w; l = $l }
}
function TyJson($qs) {
  '[' + (($qs | ForEach-Object { '{"p":' + (Js $_.p) + ',"q":' + (Js $_.q) + ',"o":[' + ((@($_.o) | ForEach-Object { Js $_ }) -join ',') + '],"a":' + $_.a + ',"w":' + (Js $_.w) + $(if ($_.l) { ',"l":' + (Js $_.l) } else { '' }) + '}' }) -join ',') + ']'
}
function TyWhen($it) { if ($it.kind -eq 'person') { 'born ' + $(if ($it.dates -match '^\s*c\.') { 'c. ' } else { '' }) + (YearLabel $it.y) } elseif ($it.kind -eq 'state') { 'from ' + (YearLabel $it.y) } else { $it.dates } }
# which came first: two items of one kind (two people by their births, two events, two states), at least gap years
# apart, a hundred when a date is approximate; used: names already asked about
function TyFirst($items, [int]$gap, [string]$seed, [hashtable]$used) {
  $its = @(TyShuffle @($items | Where-Object { $null -ne $_.y -and $_.kind -and ($_.kind -ne 'person' -or $_.life) -and ($_.kind -eq 'state' -or [EpochBuild.W]::PlainDates($_.dates)) }) $seed)   # (never "captured Jerusalem 1099")
  for ($i = 0; $i -lt $its.Count; $i++) { for ($j = $i + 1; $j -lt $its.Count; $j++) {
    $a = $its[$i]; $b = $its[$j]
    if ($a.kind -ne $b.kind -or $used.ContainsKey($a.name) -or $used.ContainsKey($b.name)) { continue }
    $need = if ($a.dates -match '^\s*c\.' -or $b.dates -match '^\s*c\.') { 100 } else { $gap }
    if ([Math]::Abs($a.y - $b.y) -lt $need) { continue }
    $f = if ($a.y -lt $b.y) { $a } else { $b }; $l = if ($a.y -lt $b.y) { $b } else { $a }
    $used[$a.name] = 1; $used[$b.name] = 1
    $p = switch ($a.kind) { 'person' { 'Who was born first?' } 'state' { 'Which began first?' } default { 'Which came first?' } }
    return (TyQ $p '' $f.name @($l.name) (($f.name + ': ' + (TyWhen $f) + ' · ' + $l.name + ': ' + (TyWhen $l)) + '.') $f.href ($seed + '|' + $f.name))
  } }
  return $null
}
# who lived these dates: a person with a lifespan of two years; the others: people of the same page born apart
function TyLived($items, [string]$seed, [hashtable]$used) {
  $pp = @($items | Where-Object { $_.kind -eq 'person' -and $_.life -and $_.dates -match '\d\s*[–-]\s*\d' })
  foreach ($x in @(TyShuffle $pp $seed)) {
    if ($used.ContainsKey($x.name)) { continue }
    $wrong = @(TyShuffle @($pp | Where-Object { $_.name -ne $x.name -and $_.dates -ne $x.dates -and [Math]::Abs($_.y - $x.y) -ge 8 }) ($seed + '|' + $x.name) | Select-Object -First 3)
    if ($wrong.Count -lt 3) { continue }
    $used[$x.name] = 1
    return (TyQ ('Who lived ' + $x.dates + '?') '' $x.name @($wrong | ForEach-Object { $_.name }) ($x.name + ': ' + $x.dates + '.') $x.href ($seed + '|o|' + $x.name))
  }
  return $null
}
# in which year: an event with one firm year; the others: the firm years of the page's other events
function TyYear($items, [string]$seed, [hashtable]$used) {
  $firm = @($items | Where-Object { $_.kind -eq 'event' } | ForEach-Object { $y = [EpochBuild.W]::Firm($_.dates, $false); if ($y -ne [int]::MinValue) { [pscustomobject]@{ it = $_; y = $y } } })
  foreach ($x in @(TyShuffle $firm $seed)) {
    if ($used.ContainsKey($x.it.name)) { continue }
    $wrong = @(TyShuffle @($firm | Where-Object { $_.y -ne $x.y } | ForEach-Object { $_.y } | Select-Object -Unique) ($seed + '|' + $x.it.name) | Select-Object -First 3)
    if ($wrong.Count -lt 3) { return $null }
    $used[$x.it.name] = 1
    return (TyQ 'In which year?' $x.it.name (YearLabel $x.y) @($wrong | ForEach-Object { YearLabel $_ }) ($x.it.dates + ': ' + $x.it.name + '.') $x.it.href ($seed + '|o|' + $x.it.name))
  }
  return $null
}
function TySpan($em) { $pts0 = $em['points']; (YearLabel ([int][double]$pts0[0][0])) + '–' + $(if ($null -eq $em['end'] -and [double]$pts0[-1][0] -ge 2025) { 'present' } else { YearLabel ([int][double]$pts0[-1][0]) }) }
# a great power of the century: one of its first three, against the great powers of other ages: three of the ten
# strongest profiles (the Institute's overall score, the same region first) that had ended or not yet begun a hundred
# years either side, picked by the century's seed, never two that share a core word (Roman Empire and Roman Republic,
# United Kingdom and United Kingdom of Great Britain and Ireland)
$TYGEN = '^(empire|kingdom|dynasty|republic|caliphate|sultanate|state|states|united|great|khanate|khaganate|confederacy|confederation|league|union|peoples|federal|principality|duchy|grand|holy|first|second|third|later|early|eastern|western|northern|southern)$'
function TyCore([string]$n) {   # (every British name is one: United Kingdom, Great Britain, British Empire)
  $sl = [EpochBuild.W]::ToSlug($n); $w = @($sl -split '-' | Where-Object { $_.Length -ge 4 -and $_ -notmatch $TYGEN } | ForEach-Object { $_.Substring(0, 4) })
  if ($sl -match 'united-kingdom|britain|british') { $w += 'brit' }; if ($w.Count) { $w } else { @($sl) }
}
function TyPower([string]$c, $rg, $pw, [string]$seed) {
  if (-not @($pw).Count) { return $null }
  $ans = @(TyShuffle @($pw | Select-Object -First 3) $seed)[0]; $an = [string]$ans['name']; $reg = [string]$ans['region']
  $pool = @($POLS | Where-Object { [double]$_['points'][-1][0] -lt $rg[0] - 100 -or [double]$_['points'][0][0] -gt $rg[1] + 100 } |
    Sort-Object @{ e = { if ([string]$_['region'] -eq $reg) { 0 } else { 1 } } }, @{ e = { if ($STATS.ContainsKey([string]$_['name'])) { -[double]$STATS[[string]$_['name']][1] } else { 0 } } }, @{ e = { [string]$_['name'] } } | Select-Object -First 10)
  $taken = @(TyCore $an); $far = New-Object Collections.Generic.List[object]
  foreach ($e in @(TyShuffle $pool ($seed + '|far'))) { $cw = @(TyCore ([string]$e['name'])); if (@($cw | Where-Object { $taken -contains $_ }).Count) { continue }; $far.Add($e); $taken += $cw; if ($far.Count -ge 3) { break } }
  if ($far.Count -lt 3) { return $null }
  $w = 'A great power of the ' + $c + ': ' + $an + ' (' + (TySpan $ans) + '). Not yet begun or already gone: ' + (ProseList @($far | ForEach-Object { [string]$_['name'] + ' (' + (TySpan $_) + ')' })) + '.'
  return (TyQ ('Which of these was a great power of the ' + $c + '?') '' $an @($far | ForEach-Object { [string]$_['name'] }) $w (ProfUrl $an) ($seed + '|o'))
}
# which stop is on the path for this reason: a reason that names neither its stop nor any other option
function TyFoldName([string]$s) { ((($s.Normalize([Text.NormalizationForm]::FormD) -replace '\p{Mn}', '').ToUpperInvariant()) -replace '[^A-Z ]', ' ' -replace '\s+', ' ').Trim() }
function TyWhy($steps, [string]$seed, [hashtable]$used) {
  $all = @(foreach ($x in $steps) { $x })   # (@() fails on a generic List in PowerShell 5.1)
  foreach ($x in @(TyShuffle $all $seed)) {
    if ($used.ContainsKey($x.name) -or -not $x.why -or (ClueOwnFault (TyFoldName $x.name) $x.why)) { continue }
    $wrong = @(TyShuffle @($all | Where-Object { $_.name -ne $x.name -and -not (ClueOwnFault (TyFoldName $_.name) $x.why) }) ($seed + '|' + $x.name) | Select-Object -First 3)
    if ($wrong.Count -lt 3) { continue }
    $used[$x.name] = 1
    return (TyQ 'Which stop is on the path for this reason?' ([string][char]0x201C + $x.why + [string][char]0x201D) $x.name @($wrong | ForEach-Object { $_.name }) ('Stop ' + $x.n + ': ' + $x.name + '.') $x.href ($seed + '|o|' + $x.name))
  }
  return $null
}
$TYLOAD = '<script>(function(){var el=document.querySelector(".ty[data-ty]");if(!el)return;var go=function(){var s=document.createElement("script");s.src="/test-yourself.js";s.onload=function(){TestYourself.mount(el);};document.head.appendChild(s);};if(location.hash==="#test-yourself"||!("IntersectionObserver" in window))return go();var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();go();}},{rootMargin:"600px"});io.observe(el);})();</script>'
$TYN = @{ century = 0; path = 0 }
function TySection($qs, [string]$on) {   # the section with its questions inline, and the loader
  $qs = @($qs | Where-Object { $_ } | Select-Object -First 5); if ($qs.Count -lt 3) { return '' }
  '<section class="ty-sec" id="test-yourself" aria-labelledby="ty-title"><h2 class="ref-sec-title" id="ty-title">Test yourself</h2><p class="ty-lede">' + $qs.Count + ' questions on ' + $on + '.</p>' +
    '<div class="ty" data-ty=""><p class="ty-loading">The questions open here once the page has loaded.</p></div><script type="application/json" class="ty-data">' + (TyJson $qs) + "</script></section>`n" + $TYLOAD + "`n"
}

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Centuries: /centuries/<slug>, /centuries/
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
Say 'century pages'
# the lands of states in each century's middle year (Dec 2026): one shared picture a century over the land, under the dots,
# written by scripts/tools/make-border-globes.js (run after make-borders.js, so a build uses the previous run's pictures)
$BGLOBE = @{}
if (Test-Path "$PSScriptRoot\border-globes.tsv") { foreach ($l in [IO.File]::ReadAllLines("$PSScriptRoot\border-globes.tsv", $U8)) { if ($l.StartsWith('#')) { continue }; $bgp = $l -split "`t"; if ($bgp.Count -ge 5) { $BGLOBE[[int]$bgp[0]] = $bgp } } }
$TIHC = @{}   # century -> Today in History events [day key, event]
foreach ($k in $DAYS) { foreach ($ev in $HIST[$k]) { $c = CentOf $ev['year']; if (-not $c) { continue }; if (-not $TIHC.ContainsKey($c)) { $TIHC[$c] = New-Object System.Collections.Generic.List[object] }; $TIHC[$c].Add(@($k, $ev)) } }
function WorldDots([double]$y) {   # the states alive in year y: small dots, profiles in gold
  $s = New-Object System.Collections.Generic.List[object]; $p = New-Object System.Collections.Generic.List[object]
  foreach ($n in $POL['nodes']) { if (-not (Alive $n $y)) { continue }; $q = $STATEW[[string]$n['id']]; if (-not $q -or $q[2]) { continue }; if ($n['p']) { $p.Add($q) } else { $s.Add($q) } }
  return @(((DotPath 'map-dot-s' $s) + (DotPath 'map-dot-p' $p)), ($s.Count + $p.Count))
}
$CENTINFO = @{}
for ($ci = 0; $ci -lt $CENTPAGES.Count; $ci++) {
  $c = $CENTPAGES[$ci]; $cs = $CSTAT[$c]; $slug = CenturySlug $c; $path = '/centuries/' + $slug; $rg = CentRange $c; $mid = CentMid $c
  $ct = CentTitle $c; $dec = CentDecades $c; $midLbl = Yr $mid
  # great powers: profiles alive in the century, by the Institute's overall score
  $cw = @{}; foreach ($em in $POLS) { $pts0 = $em['points']; if ([double]$pts0[0][0] -le $rg[1] -and [double]$pts0[-1][0] -ge $rg[0]) { $w = CenturyWeight $em $rg; if ($w -gt 0.05) { $cw[[string]$em['name']] = $w } } }
  $pw = @($POLS | Where-Object { $cw.ContainsKey([string]$_['name']) } | Sort-Object @{ e = { $cw[[string]$_['name']] }; Descending = $true }, @{ e = { [string]$_['name'] } } | Select-Object -First 12)
  $CENTINFO[$c] = @{ slug = $slug; alive = $cs.alive.Count; founded = $cs.founded.Count; ended = $cs.ended.Count; powers = @($pw | Select-Object -First 3 | ForEach-Object { [string]$_['name'] }); ents = $cs.ents.Count }
  $wd = WorldDots $mid
  $crumb = Crumbs @(@('Home', '/'), @('Centuries', '/centuries/'), @($ct, $null))
  $sb = New-Object Text.StringBuilder(60000)
  [void]$sb.Append('<main id="main" class="cen-page ref-page">' + "`n<div class=`"cen-wrap`">`n" + $crumb[0] + "`n")
  $lede = 'In ' + $dec + ', ' + $cs.alive.Count.ToString('N0') + ' recorded states existed somewhere in the world. ' + $cs.founded.Count.ToString('N0') + ' were founded and ' + $cs.ended.Count.ToString('N0') + ' came to an end. ' +
    $(if ($pw.Count) { 'The great powers of the age included ' + (ProseList @($pw | Select-Object -First 3 | ForEach-Object { 'the ' + (Hx ([string]$_['name'])) })) + '.' } else { '' })
  [void]$sb.Append('<header class="ref-head cen-head"><p class="cty-kicker">History by century · ' + (Hx ($dec.Substring(0, 1).ToUpperInvariant() + $dec.Substring(1))) + '</p><h1 class="research-title">The ' + (Hx $ct) + '</h1><p class="ref-lede">' + $lede + "</p></header>`n")
  $bar = '<nav class="ref-letters ref-centuries" aria-label="Centuries">' + (($CENTPAGES | ForEach-Object { '<a href="/centuries/' + (CenturySlug $_) + '"' + $(if ($_ -eq $c) { ' aria-current="page"' } else { '' }) + '>' + (Hx ($_ -replace ' century', ' c.')) + '</a>' }) -join '') + '</nav>'
  [void]$sb.Append($bar + "`n")
  $bgl = $BGLOBE[[int]$mid]; $bgImg = ''; $bgAttr = ''; $bgKey = ''
  if ($bgl) {
    $bgImg = '<image class="map-bd" href="/maps/globes/b' + $mid + '.svg?v=' + $bgl[3] + '" x="0" y="0" width="20400" height="10000"/>'
    $bgAttr = ' data-bd="' + (Hx ($bgl[4] + '|' + $bgl[1])) + '"'
    $bgKey = '<span class="map-key"><i class="k-b"></i>Lands in ' + (Hx (Yr ([int]$bgl[1]))) + ', where their borders are recorded</span>'
  }
  [void]$sb.Append('<figure class="cen-map">' + (MapWorld ($bgImg + $wd[0]) "The world as two globes: states that existed in $midLbl" '' $bgAttr) +
    '<figcaption><span class="map-key"><i class="k-p"></i>Profile</span><span class="map-key"><i class="k-s"></i>State</span>' + $bgKey + '<span>' + $wd[1] + ' states with a known seat in ' + (Hx $midLbl) + '</span><a href="/atlas?year=' + $mid + '">See ' + (Hx $midLbl) + ' in the atlas &rarr;</a></figcaption></figure>' + "`n")
  if ($pw.Count) {
    [void]$sb.Append('<section><h2 class="ref-sec-title">Great powers</h2><p class="cty-note">Profiles of the ' + (Hx $c) + ', ranked by their military, territorial, economic and historical weight in the Institute&#8217;s analysis and by how strong they were in these hundred years.</p><ul class="pcards">')
    foreach ($em in $pw) {
      $nm = [string]$em['name']; $url = '/empire/' + [EpochBuild.W]::ToSlug($nm); $pk = PeakYear $em; $pts0 = $em['points']
      $sub = $(if ($STATS.ContainsKey($nm)) { 'Score ' + $STATS[$nm][1].ToString('0.0', $INV) + '/10' } else { '' }) + $(if ($null -ne $pk -and (CentOf $pk) -eq $c) { ' · <b>at its peak c. ' + (Hx (Yr $pk)) + '</b>' } else { '' })
      [void]$sb.Append((ProfCard $url $nm ((Yr $pts0[0][0]) + ' – ' + (Yr $pts0[-1][0])) $sub))
    }
    [void]$sb.Append("</ul></section>`n")
  }
  $evs = TopEntries @($cs.ents | Where-Object { $_.type -eq 'event' -or $_.conflict }) 12
  $ppl = TopEntries @($cs.ents | Where-Object { $_.type -eq 'person' }) 12
  $wks = TopEntries @($cs.ents | Where-Object { $_.type -eq 'work' -or $_.type -eq 'idea' }) 8
  # kept for the century's worksheet (Teachers' corner)
  $CENTINFO[$c].evs = TopEntries @($cs.ents | Where-Object { $_.type -eq 'event' -or $_.conflict }) 30; $CENTINFO[$c].ppl = TopEntries @($cs.ents | Where-Object { $_.type -eq 'person' }) 30
  $CENTINFO[$c].pw = $pw; $CENTINFO[$c].mid = $mid; $CENTINFO[$c].dec = $dec
  if ($evs.Count) { [void]$sb.Append('<section><h2 class="ref-sec-title">Key events</h2><ul class="enc-seealso">' + (($evs | ForEach-Object { EntTile $_ }) -join '') + '</ul>' + $(if ($CENT.ContainsKey($c)) { '<p class="cen-more"><a class="enc-random-link" href="/encyclopedia/conflicts/' + $slug + '">All ' + $CENT[$c].Count + ' battles, wars and treaties of the ' + (Hx $c) + ' &rarr;</a></p>' } else { '' }) + "</section>`n") }
  if ($ppl.Count) { [void]$sb.Append('<section><h2 class="ref-sec-title">People</h2><ul class="enc-seealso">' + (($ppl | ForEach-Object { EntTile $_ }) -join '') + "</ul></section>`n") }
  if ($wks.Count) { [void]$sb.Append('<section><h2 class="ref-sec-title">Works and ideas</h2><ul class="enc-seealso">' + (($wks | ForEach-Object { EntTile $_ }) -join '') + "</ul></section>`n") }
  foreach ($grp in @(@('founded', 'States founded'), @('ended', 'States that came to an end'))) {
    $lst = @($cs[$grp[0]] | Sort-Object @{ e = { [double]$(if ($grp[0] -eq 'founded') { $_['s'] } else { $_['e'] }) } }, @{ e = { [string]$_['n'] } })
    if (-not $lst.Count) { continue }
    [void]$sb.Append('<section><h2 class="ref-sec-title">' + $grp[1] + ' <span class="n">' + $lst.Count + '</span></h2>')
    if ($lst.Count -gt 40) { [void]$sb.Append('<ul class="ref-cent-list cen-states">' + (($lst | Select-Object -First 40 | ForEach-Object { StateItem $_ }) -join '') + '</ul><details class="cen-all"><summary>Show all ' + $lst.Count + '</summary><ul class="ref-cent-list cen-states">' + (($lst | Select-Object -Skip 40 | ForEach-Object { StateItem $_ }) -join '') + '</ul></details>') }
    else { [void]$sb.Append('<ul class="ref-cent-list cen-states">' + (($lst | ForEach-Object { StateItem $_ }) -join '') + '</ul>') }
    [void]$sb.Append("</section>`n")
  }
  if ($TIHC.ContainsKey($c)) {
    $tl = @($TIHC[$c] | Sort-Object @{ e = { [double]$_[1]['year'] } } | Select-Object -First 10)
    [void]$sb.Append('<section><h2 class="ref-sec-title">On this day</h2><ul class="cen-days">' + (($tl | ForEach-Object { '<li><a href="/today-in-history/' + (DaySlug $_[0]) + '"><span class="dt">' + (DayLabel $_[0]) + ' ' + (Hx ([string]$_[1]['yearDisplay'])) + '</span><span class="nm">' + (Hx ([string]$_[1]['title'])) + '</span></a></li>' }) -join '') + "</ul></section>`n")
  }
  $cyrs = @($YEARLIST | Where-Object { $_ -ge $rg[0] -and $_ -le $rg[1] })
  if ($cyrs.Count) { [void]$sb.Append('<section><h2 class="ref-sec-title">Year by year <span class="n">' + $cyrs.Count + '</span></h2><p class="cty-note">The years of the ' + (Hx $c) + ' with a page of their own: their events, births and deaths, and the states founded and ended.</p><ul class="cty-chips yr-chips">' + (($cyrs | ForEach-Object { '<li><a href="' + (YearHref $_) + '">' + (Hx (YearLabel $_)) + '</a></li>' }) -join '') + "</ul></section>`n") }
  # Test yourself: from the key events, people and great powers shown above
  $tyU = @{}; $tyS = 'ty-' + $slug
  $tyEv = @($evs | Where-Object { $_.dates -notmatch '^\s*c\.' -and [EpochBuild.W]::PlainDates($_.dates) } | ForEach-Object { WsItem $_ '' }); $tyPp = @($ppl | ForEach-Object { WsItem $_ '' })
  $tyH = TySection @((TyFirst $tyEv 10 ($tyS + '-f1') $tyU), (TyLived $tyPp ($tyS + '-l') $tyU), (TyPower $c $rg $pw ($tyS + '-p')), (TyYear $tyEv ($tyS + '-y') $tyU), (TyFirst $tyEv 10 ($tyS + '-f2') $tyU)) ('the ' + (Hx $c) + ': its events, people and great powers')
  if ($tyH) { $TYN.century++ }; [void]$sb.Append($tyH)
  $pv = if ($ci -gt 0) { $CENTPAGES[$ci - 1] } else { $null }; $nx = if ($ci -lt $CENTPAGES.Count - 1) { $CENTPAGES[$ci + 1] } else { $null }
  [void]$sb.Append('<nav class="ref-prevnext" aria-label="Neighbouring centuries">' + $(if ($pv) { '<a class="prev" rel="prev" href="/centuries/' + (CenturySlug $pv) + '"><span class="lbl">&larr; Previous century</span><span class="nm">' + (Hx (CentTitle $pv)) + '</span></a>' } else { '' }) +
    $(if ($nx) { '<a class="next" rel="next" href="/centuries/' + (CenturySlug $nx) + '"><span class="lbl">Next century &rarr;</span><span class="nm">' + (Hx (CentTitle $nx)) + '</span></a>' } else { '' }) + "</nav>`n")
  [void]$sb.Append((CiteBox "The $ct" ($SITE + $path) 'The Epoch Institute') + "`n</div>`n</main>`n")
  # the title gives the century's years and what the page holds, the description its best-known events and people
  # (12 Nov 2026: century pages were shown for "14th century" at position 7-9 and clicked 3 times in 1,000)
  $cenN = [int]([regex]::Match($c, '^\d+').Value); $cenRange = if ($c -match 'BCE') { "$($cenN * 100 - 1)–$(($cenN - 1) * 100) BCE" } elseif ($cenN -eq 1) { '1–99' } else { "$(($cenN - 1) * 100)–$($cenN * 100 - 1)" }
  $title = "The $($ct -replace ' century', ' Century') ($cenRange): Events, People, Empires and Map — The Epoch Institute"
  $cenEv = @($evs | Select-Object -First 3 | ForEach-Object { [string]$_.name }); $cenPp = @($ppl | Select-Object -First 3 | ForEach-Object { [string]$_.name })
  $desc = if ($cenEv.Count -ge 2 -and $cenPp.Count -ge 2) { [EpochBuild.W]::Summary("The $c ($cenRange): $($cenEv -join ', '); $($cenPp -join ', '); $($cs.alive.Count.ToString('N0')) states, the great powers and a world map of $midLbl.", 158) }
    else { [EpochBuild.W]::Summary("The $c ($dec) in world history: $($cs.alive.Count.ToString('N0')) states, the great powers of the age, key events and people, and a map of the world in $midLbl.", 155) }
  $ld = $crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js ($SITE + $path)) + $(if ($rg[0] -ge 0) { ',"temporalCoverage":' + (Js ($rg[0].ToString('0000') + '/' + $rg[1].ToString('0000'))) } else { '' }) + ',"isPartOf":{"@type":"WebSite","name":"The Epoch Institute","url":"' + $SITE + '/"}}'
  $ogY = '/images/og/century-' + $slug + '.jpg'
  Emit $path (Page @{ title = $title; desc = $desc; path = $path; type = 'website'; img = $(if (Test-Path (Join-Path $Repo ($ogY.TrimStart('/') -replace '/', '\'))) { $ogY }); imgW = 1200; imgH = 630; ld = $ld; nav = 'centuries'; body = $sb.ToString() })
}
# index: a histogram of the states alive in each century, then the centuries with their great powers
$maxA = ($CENTPAGES | ForEach-Object { $CENTINFO[$_].alive } | Measure-Object -Maximum).Maximum
$crumb = Crumbs @(@('Home', '/'), @('Centuries', $null))
$sb = New-Object Text.StringBuilder(30000)
[void]$sb.Append('<main id="main" class="cen-page ref-page">' + "`n<div class=`"cen-wrap`">`n" + $crumb[0] + "`n")
[void]$sb.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">History by Century</h1><p class="ref-lede">Five thousand years, one century at a time: the states and great powers of each age, its key events and people, and a map of the world at mid-century.</p></header>' + "`n")
[void]$sb.Append('<figure class="cen-hist"><ol class="cen-bars">' + (($CENTPAGES | ForEach-Object { $ii = $CENTINFO[$_]; '<li><a href="/centuries/' + $ii.slug + '" title="' + (Hx (CentTitle $_)) + ': ' + $ii.alive + ' states"><span class="cen-bar" style="height:' + ([Math]::Max(2, $ii.alive / $maxA * 100)).ToString('0.0', $INV) + '%"></span><span class="cen-lbl">' + (Hx (($_ -replace ' century', '') -replace ' BCE', ' BC')) + '</span></a></li>' }) -join '') +
  '</ol><figcaption>Recorded states alive in each century</figcaption></figure>' + "`n")
[void]$sb.Append('<ul class="cen-cards">')
foreach ($c in $CENTPAGES) {
  $ii = $CENTINFO[$c]
  [void]$sb.Append('<li><a href="/centuries/' + $ii.slug + '"><span class="cen-c-t">' + (Hx (CentTitle $c)) + '</span><span class="cen-c-d">' + (Hx (CentDecades $c)) + '</span><span class="cen-c-n">' + $ii.alive.ToString('N0') + ' states · ' + $ii.founded + ' founded · ' + $ii.ents.ToString('N0') + $(if ($ii.ents -eq 1) { ' entry' } else { ' entries' }) + '</span>' +
    $(if ($ii.powers.Count) { '<span class="cen-c-p">' + (Hx ($ii.powers -join ' · ')) + '</span>' } else { '' }) + '</a></li>')
}
[void]$sb.Append("</ul>`n</div>`n</main>`n")
$title = 'History by Century: ' + $CENTPAGES.Count + ' Centuries of World History — The Epoch Institute'
$desc = [EpochBuild.W]::Summary("World history one century at a time, from the $($CENTPAGES[0]) to the $($CENTPAGES[-1]): states, great powers, key events and people, with maps.", 155)
Emit '/centuries/' (Page @{ title = $title; desc = $desc; path = '/centuries/'; type = 'website'; img = (Poster 'page-centuries'); imgW = 1200; imgH = 630; ld = ($crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js "$SITE/centuries/") + '}'); nav = 'centuries'; body = $sb.ToString() })
Say "century pages: $($CENTPAGES.Count)"

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Glossary: /encyclopedia/glossary (the term entries, A-Z)
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
$TERMS = @($ENT | Where-Object { $_.type -eq 'term' })
$glL = [ordered]@{}; foreach ($e in $TERMS) { if (-not $glL.Contains($e.L)) { $glL[$e.L] = New-Object System.Collections.Generic.List[object] }; $glL[$e.L].Add($e) }
$crumb = Crumbs @(@('Home', '/'), @('Encyclopedia', '/encyclopedia/'), @('Glossary', $null))
$sb = New-Object Text.StringBuilder(200000)
[void]$sb.Append('<main id="main" class="enc-page ref-page">' + "`n<div class=`"enc-wrap gl-wrap`">`n" + $crumb[0] + "`n")
[void]$sb.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Glossary of Historical Terms</h1><p class="ref-lede">' + $TERMS.Count.ToString('N0') + ' terms of government, war, faith, law and society that appear in the profiles and the encyclopedia, each with a short definition and a link to its full entry.</p></header>' + "`n")
[void]$sb.Append('<nav class="ref-letters gl-letters" aria-label="Letters">' + (($LETTERS | ForEach-Object { if ($glL.Contains($_)) { '<a href="#gl-' + $_ + '">' + (LetterLabel $_) + '</a>' } else { '<span>' + (LetterLabel $_) + '</span>' } }) -join '') + "</nav>`n")
foreach ($L in $glL.Keys) {
  [void]$sb.Append('<section class="gl-letter" id="gl-' + $L + '"><h2>' + (LetterLabel $L) + '</h2><dl class="gl-list">')
  foreach ($e in $glL[$L]) { [void]$sb.Append('<div id="' + $e.slug + '"><dt><a href="/encyclopedia/' + $e.slug + '">' + (Hx $e.name) + '</a>' + $(if ($e.aka.Count) { ' <span class="gl-aka">(' + (Hx (($e.aka | Select-Object -First 2 | ForEach-Object { [string]$_ }) -join ', ')) + ')</span>' } else { '' }) + '</dt><dd>' + (Hx ([EpochBuild.W]::FirstSentence($e.desc, 240))) + '</dd></div>') }
  [void]$sb.Append("</dl></section>`n")
}
[void]$sb.Append("</div>`n</main>`n")
$title = "Glossary of Historical Terms: $($TERMS.Count) Definitions — The Epoch Institute"
$desc = [EpochBuild.W]::Summary("$($TERMS.Count) terms of history explained in a sentence each, from $($TERMS[0].name) to $($TERMS[-1].name): offices, institutions, laws, warfare and faith, with links to full entries.", 155)
$ld = $crumb[1] + ',{"@type":"DefinedTermSet","name":"Glossary of Historical Terms","url":' + (Js "$SITE/encyclopedia/glossary") + ',"description":' + (Js $desc) + ',"hasDefinedTerm":[' + (($TERMS | ForEach-Object { '{"@type":"DefinedTerm","name":' + (Js $_.name) + ',"url":' + (Js ($SITE + '/encyclopedia/' + $_.slug)) + '}' }) -join ',') + ']}'
Emit '/encyclopedia/glossary' (Page @{ title = $title; desc = $desc; path = '/encyclopedia/glossary'; type = 'website'; ld = $ld; nav = 'glossary'; body = $sb.ToString() })

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Reading paths: /paths/<slug>, /paths/ (from reading-paths.js)
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
$rpText = [IO.File]::ReadAllText("$Repo\reading-paths.js", $U8); $i0 = $rpText.IndexOf('var READING_PATHS = ') + 20; $i1 = $rpText.LastIndexOf('];')
$RP = @($JSS.DeserializeObject([EpochBuild.W]::QuoteKeys($rpText.Substring($i0, $i1 - $i0 + 1)))); $rpText = $null
# a path card's strip: three different pictures (two entries can share one Commons file), maps and diagrams only when
# there is nothing else
function PicSource([string]$img) { if ($img -match '^/images/encyclopedia/(.+)\.jpg$' -and $BY.ContainsKey($Matches[1]) -and $BY[$Matches[1]].cr) { [string]$BY[$Matches[1]].cr['source'] } else { '' } }
function PicIsChart([string]$src) { $src -match '(?i)\.svg$' -or $src -match '(?i)(?<![a-z])(map|maps|mapa|carte|karte|locator|location|diagram|plan|territor(y|ies)|extent)(?![a-z])' }
# a person's picture that shows the person (Who Said It?, the "Who is this?" flashcards): never one of
# scripts/no-portrait.tsv (scenes, maps, a burial suit: checked by eye) nor a map or diagram; -Strict also leaves out
# coins, seals, steles and inscriptions by the Commons file name (fine for a speaker, poor as a portrait to guess)
$NOFACE = @{}; foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\no-portrait.tsv", $U8)) { if ($l -and -not $l.StartsWith('#')) { $NOFACE[$l.Split("`t")[0]] = 1 } }
function PicFace($e, [switch]$Strict) {
  if (-not $e.img -or $NOFACE.ContainsKey($e.slug)) { return $false }
  $src = PicSource ([string]$e.img); if (PicIsChart $src) { return $false }
  -not $Strict -or $src -notmatch '(?i)(?<![a-z])(coins?|dinars?|dirhams?|deniers?|staters?|drachms?|tetradrachms?|solidus|aureus|follis|penny|siliqua|tremissis|seals?|stel[ae]|tablets?|inscriptions?|obverse|reverse)(?![a-z])'
}
function PathThumbs($p) {
  $seen = @{}; $all = New-Object Collections.Generic.List[object]
  foreach ($st in @($p['steps'])) { $im = [string]$st['img']; if (-not $im) { continue }; $src = PicSource $im; $key = if ($src) { $src } else { $im }; if ($seen.ContainsKey($key)) { continue }; $seen[$key] = 1; $all.Add([pscustomobject]@{ im = $im; chart = [bool](PicIsChart $src) }) }
  $pick = @($all | Where-Object { -not $_.chart } | Select-Object -First 3)
  if ($pick.Count -lt 3) { $pick += @($all | Where-Object { $_.chart } | Select-Object -First (3 - $pick.Count)) }
  ($pick | ForEach-Object { '<img src="' + (Hx $_.im) + '" alt="" loading="lazy" width="64" height="64">' }) -join ''
}
$RTYPE = @{ strategist = 'the Strategist'; navigator = 'the Navigator'; thinker = 'the Thinker'; chronicler = 'the Chronicler'; builder = 'the Builder'; timekeeper = 'the Timekeeper' }
function PathTypes($p) {   # the reader types this path suits (from /start), as a small badge line
  if (-not $p['types'] -or -not @($p['types']).Count) { return '' }
  '<p class="path-types">Suits <a href="/start">' + ((@($p['types']) | ForEach-Object { Hx ([string]$RTYPE[[string]$_]) }) -join '</a> · <a href="/start">') + '</a></p>'
}
function PathCard($p) { '<a class="path-card" href="/paths/' + $p['slug'] + '"><span class="path-thumbs">' + (PathThumbs $p) + '</span><span class="path-card-body"><span class="featured-region">' + @($p['steps']).Count + ' stops' + $(if ($p['types'] -and @($p['types']).Count) { ' · ' + ((@($p['types']) | ForEach-Object { [string]$RTYPE[[string]$_] }) -join ', ') } else { '' }) + '</span><span class="path-card-title">' + (Hx ([string]$p['title'])) + '</span><span class="path-card-tag">' + (Hx ([string]$p['tagline'])) + '</span></span></a>' }
for ($pi2 = 0; $pi2 -lt $RP.Count; $pi2++) {
  $p = $RP[$pi2]; $slug = [string]$p['slug']; $path = '/paths/' + $slug; $steps = @($p['steps'])
  $crumb = Crumbs @(@('Home', '/'), @('Reading Paths', '/paths/'), @([string]$p['title'], $null))
  $sb = New-Object Text.StringBuilder(20000)
  [void]$sb.Append('<main id="main" class="paths-page ref-page">' + "`n<div class=`"paths-wrap`">`n" + $crumb[0] + "`n<article class=`"path-view`">`n")
  [void]$sb.Append('<div class="path-head"><p class="featured-region">Reading path · ' + $steps.Count + ' stops</p><h1 class="path-title">' + (Hx ([string]$p['title'])) + '</h1><p class="path-tagline">' + (Hx ([string]$p['tagline'])) + '</p><p class="path-intro">' + (Hx ([string]$p['intro'])) + '</p>' + (PathTypes $p) + '<p class="path-print-row"><button type="button" class="ws-print path-print">Print this path</button></p>' + "</div>`n<ol class=`"path-steps`">")
  for ($k = 0; $k -lt $steps.Count; $k++) {
    $s = $steps[$k]
    # the stop's first sentence, shown only in print (the booklet "Print this path" makes): its entry's, or for a profile
    # the profile's own entry's (ENC_LINKS.self)
    $psHr = [string]$s['href']; $psDe = $null
    if ($psHr -match '^/encyclopedia/([^/#?]+)$' -and $BY.ContainsKey($Matches[1])) { $psDe = $BY[$Matches[1]].desc }
    elseif ($EMPURL.ContainsKey($psHr)) { $psPn = [string]$EMPURL[$psHr]['name']; if ($EL['self'].ContainsKey($psPn) -and $BY.ContainsKey([string]$EL['self'][$psPn])) { $psDe = $BY[[string]$EL['self'][$psPn]].desc } }
    $psLede = if ($psDe) { '<span class="path-step-lede">' + (Hx (@([EpochBuild.W]::Sentences([string]$psDe)) | Select-Object -First 1)) + '</span>' } else { '' }
    [void]$sb.Append('<li><a class="path-step" href="' + (Hx ([string]$s['href'])) + '">' + $(if ($s['img']) { '<img src="' + (Hx ([string]$s['img'])) + '" alt="" loading="lazy" width="96" height="96">' } else { '<span class="path-step-ph">' + ($k + 1) + '</span>' }) +
      '<span class="path-step-body"><span class="path-step-kind">' + ($k + 1) + ' · ' + (Hx ([string]$s['meta'])) + '</span><span class="path-step-name">' + (Hx ([string]$s['name'])) + '</span><span class="path-step-why">' + (Hx ([string]$s['why'])) + '</span>' + $psLede + '</span></a></li>')
  }
  [void]$sb.Append("</ol>`n")
  # Test yourself: from the stops, their dates and the reasons the path gives for them
  $tyU = @{}; $tySt = WsSteps $p; $tyS = 'ty-path-' + $slug
  $tyH = TySection @((TyWhy $tySt ($tyS + '-w1') $tyU), (TyFirst $tySt 20 ($tyS + '-f1') $tyU), (TyLived $tySt ($tyS + '-l') $tyU), (TyWhy $tySt ($tyS + '-w2') $tyU), (TyFirst $tySt 20 ($tyS + '-f2') $tyU)) 'this path and its stops'
  if ($tyH) { $TYN.path++ }; [void]$sb.Append($tyH)
  $pv = $RP[($pi2 - 1 + $RP.Count) % $RP.Count]; $nx = $RP[($pi2 + 1) % $RP.Count]
  [void]$sb.Append($SUPFOOT.Replace('@@SRC@@', 'path') + "`n")
  [void]$sb.Append('<nav class="ref-prevnext" aria-label="Other reading paths"><a class="prev" rel="prev" href="/paths/' + $pv['slug'] + '"><span class="lbl">&larr; Previous path</span><span class="nm">' + (Hx ([string]$pv['title'])) + '</span></a><a class="next" rel="next" href="/paths/' + $nx['slug'] + '"><span class="lbl">Next path &rarr;</span><span class="nm">' + (Hx ([string]$nx['title'])) + "</span></a></nav>`n")
  [void]$sb.Append('<p class="enc-article-foot"><a class="enc-random-link" href="/paths/">All reading paths &rarr;</a></p>' + "`n</article>`n</div>`n</main>`n")
  $title = [string]$p['title'] + ': A Reading Path — The Epoch Institute'
  $desc = [EpochBuild.W]::Summary([string]$p['tagline'] + ' ' + [string]$p['intro'], 155)
  $ld = $crumb[1] + ',{"@type":"ItemList","name":' + (Js ([string]$p['title'])) + ',"description":' + (Js ([string]$p['tagline'])) + ',"url":' + (Js ($SITE + $path)) + ',"itemListOrder":"https://schema.org/ItemListOrderAscending","numberOfItems":' + $steps.Count + ',"itemListElement":[' +
    ((0..($steps.Count - 1) | ForEach-Object { '{"@type":"ListItem","position":' + ($_ + 1) + ',"name":' + (Js ([string]$steps[$_]['name'])) + ',"url":' + (Js ($SITE + [string]$steps[$_]['href'])) + '}' }) -join ',') + ']}'
  $img1 = @($steps | Where-Object { $_['img'] } | Select-Object -First 1); $isz = if ($img1.Count) { ImgSize ([string]$img1[0]['img']) } else { $null }
  $ogP = Poster ('path-' + $slug)
  Emit $path (Page @{ title = $title; desc = $desc; path = $path; type = 'article'; img = $(if ($ogP) { $ogP } elseif ($isz) { [string]$img1[0]['img'] }); imgW = $(if ($ogP) { 1200 } elseif ($isz) { $isz[0] }); imgH = $(if ($ogP) { 630 } elseif ($isz) { $isz[1] }); ld = $ld; nav = 'paths'; body = $sb.ToString() })
}
$crumb = Crumbs @(@('Home', '/'), @('Reading Paths', $null))
$body = "<script>(function(){var h=location.hash.slice(1);if(/^[a-z0-9-]+`$/.test(h)&&h!=='index')location.replace('/paths/'+h);})();</script>`n" +
  '<main id="main" class="paths-page ref-page">' + "`n<div class=`"paths-wrap`">`n" + $crumb[0] + "`n" +
  '<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Reading Paths</h1><p class="ref-lede">Curated routes through the profiles and the encyclopedia. Pick a theme and follow it across empires, people and events, one stop at a time.</p></header>' + "`n" +
  '<div class="paths-grid">' + (($RP | ForEach-Object { PathCard $_ }) -join '') + "</div>`n</div>`n</main>`n"
$title = 'Reading Paths Through World History — The Epoch Institute'
$desc = 'Curated routes through world history: the Silk Road, the steppe empires, the crusades, great conquerors and explorers, one stop at a time.'
Emit '/paths/' (Page @{ title = $title; desc = $desc; path = '/paths/'; type = 'website'; img = (Poster 'page-paths'); imgW = 1200; imgH = 630; ld = ($crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js "$SITE/paths/") + '}'); nav = 'paths'; body = $body })
Say "glossary: $($TERMS.Count) terms; reading paths: $($RP.Count); Test yourself on $($TYN.century) century and $($TYN.path) path pages"

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Great Speeches: /speeches/<slug> (the setting, the famous words and their source, what followed, connected entries)
# and /speeches/ by era. Data: speeches-data.js (short passages only; see its header).
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# ($SPS, sorted by year, was read before the entry pages)
$SPERA = [ordered]@{ ancient = 'The ancient world'; medieval = 'The medieval world'; earlymodern = 'The early modern world'; revolutions = 'The age of revolutions'; nineteenth = 'The nineteenth century'; twentieth = 'The early twentieth century'; postwar = 'The world since 1945' }
$spMiss = New-Object Collections.Generic.List[string]
# the complete texts of the speeches in the public domain, imported by scripts/fetch-speech-texts.ps1
$SPTXT = @{}
foreach ($f in @(Get-ChildItem "$Repo\data\speech-texts\*.json" -ErrorAction SilentlyContinue)) { $o = $JSS.DeserializeObject([IO.File]::ReadAllText($f.FullName, $U8)); $SPTXT[[string]$o['slug']] = $o }
function SpPortrait($s) { $sl = [string]$s['speakerSlug']; if ($sl -and $BY.ContainsKey($sl) -and $BY[$sl].img) { [string]$BY[$sl].img } else { '' } }
function SpChip([string]$pair) {
  $q = $pair -split '\|', 2
  if ($q[0] -match '^/encyclopedia/(.+)$' -and -not $BY.ContainsKey($Matches[1])) { $spMiss.Add($q[0]) }
  '<a class="tih-tag' + $(if ($q[0] -like '/empire/*') { ' tih-tag-profile' } else { ' enc-link' }) + '" href="' + (Hx $q[0]) + '">' + (Hx $q[1]) + '</a>'
}
for ($si = 0; $si -lt $SPS.Count; $si++) {
  $s = $SPS[$si]; $slug = [string]$s['slug']; $path = '/speeches/' + $slug
  $crumb = Crumbs @(@('Home', '/'), @('Great Speeches', '/speeches/'), @([string]$s['title'], $null))
  $isPara = ([string]$s['kind'] -eq 'paraphrase'); $isCopy = [bool]$s['copyright']
  $spk = if ($s['speakerSlug'] -and $BY.ContainsKey([string]$s['speakerSlug'])) { '<a class="enc-link" href="/encyclopedia/' + $s['speakerSlug'] + '">' + (Hx ([string]$s['speaker'])) + '</a>' } else { Hx ([string]$s['speaker']) }
  $chips = New-Object Text.StringBuilder
  if ($s['empire']) { [void]$chips.Append((SpChip ([string]$s['empire']))) }
  foreach ($l in @($s['links'])) { if ($l) { [void]$chips.Append((SpChip ([string]$l))) } }
  $led = New-Object Text.StringBuilder
  foreach ($l in @($s['led'])) { if ($l) { [void]$led.Append((SpChip ([string]$l))) } }
  # full: "url|source" - the complete text at a free, reliable source (opens in a new tab); when the text itself is
  # here (data/speech-texts/<slug>.json), the page carries it and the button leads down to it
  $full = if ($s['full']) { [string]$s['full'] -split '\|', 2 } else { $null }
  $ft = $SPTXT[$slug]; $ftw = 0; $ftm = 0
  if ($ft) { $ftw = [int]$ft['words']; $ftm = [Math]::Max(1, [int][Math]::Round($ftw / 200.0)) }
  # a text the source gives in part or at second hand (its credit says passages, extracts, abridged, reported) is
  # headed "From the speech", not "The full speech"
  $ftPart = $ft -and ([string]$ft['credit'] -match '\b(passages|extracts|abridged|reported|reports)\b')
  $ftH = if ($ftPart) { 'From the speech' } else { 'The full speech' }; $ftRead = if ($ftPart) { 'Read the text' } else { 'Read the full speech' }
  $sb = New-Object Text.StringBuilder(9000)
  [void]$sb.Append('<main id="main" class="sp-page ref-page">' + "`n<div class=`"sp-wrap`">`n" + $crumb[0] + "`n<article class=`"sp-view`">`n")
  # the speaker's portrait (the speaker's entry picture; its credit is on that entry)
  $por = SpPortrait $s; $ogS = Poster ('speech-' + $slug)
  [void]$sb.Append('<header class="sp-head">' + $(if ($por) { '<a class="sp-portrait" href="/encyclopedia/' + $s['speakerSlug'] + '" tabindex="-1" aria-hidden="true"><img src="' + $por + '" alt="" width="104" height="104"></a>' } else { '' }) + '<p class="featured-region">' + (Hx ([string]$s['display'])) + ' · ' + (Hx ([string]$s['place'])) + '</p><h1 class="sp-title">' + (Hx ([string]$s['title'])) + '</h1><p class="sp-by">' + $spk + "</p></header>`n")
  [void]$sb.Append('<section class="sp-sec"><h2>The setting</h2><p>' + (Hx ([string]$s['before'])) + "</p></section>`n")
  [void]$sb.Append('<section class="sp-sec"><h2>' + $(if ($isPara) { 'In substance' } else { 'Key passage' }) + '</h2>' +
    $(if ($isPara) { '<p class="sp-para">' + (Hx ([string]$s['excerpt'])) + '</p>' } else { '<blockquote class="sp-quote"><p>' + (Hx ([string]$s['excerpt'])) + '</p></blockquote>' }) +
    '<p class="sp-source">' + (Hx ([string]$s['source'])) + $(if ($isCopy) { ' Quoted briefly: the full text is still under copyright.' } else { '' }) + '</p>' +
    '<div class="sp-full">' +
    # a short full text stands open just below: the button is only for a folded one
    $(if ($ft -and $ftw -gt 600) { '<a class="sp-full-link" href="#full-text">' + $ftRead + '<span aria-hidden="true"> &#8595;</span></a><span class="sp-full-src">' + $ftw.ToString('N0') + ' words · about ' + $ftm + ' min</span>' }
      elseif (-not $ft -and $full) { '<a class="sp-full-link" href="' + (Hx $full[0]) + '" target="_blank" rel="noopener">Read the complete text<span aria-hidden="true"> &#8599;</span></a><span class="sp-full-src">' + (Hx $full[1]) + '</span>' } else { '' }) +
    $(if (-not $isPara) { '<button type="button" class="sp-share" data-share-text="' + (Hx ([string][char]0x201C + [string]$s['excerpt'] + [string][char]0x201D + ' ' + [string][char]0x2014 + ' ' + [string]$s['speaker'] + ', ' + [string]$s['title'])) + '"' + $(if ($ogS) { ' data-share-img="' + $ogS + '"' } else { '' }) + '>Share this quote</button>' } else { '' }) +
    "</div></section>`n")
  if ($ft) {
    $ftb = New-Object Text.StringBuilder
    foreach ($fp in @($ft['paras'])) { [void]$ftb.Append('<p>' + ((Hx ([string]$fp)) -replace "`n", '<br>') + '</p>') }
    $ftLang = if ($ft['lang'] -and [string]$ft['lang'] -ne 'en') { ' lang="' + $ft['lang'] + '"' } else { '' }
    $ftBody = '<div class="sp-ft-body"' + $ftLang + '>' + $ftb.ToString() + '</div>'
    [void]$sb.Append('<section class="sp-sec sp-ft" id="full-text"><h2>' + $ftH + '</h2>' +
      $(if ($ftw -le 600) { $ftBody } else { '<details class="sp-ft-fold"><summary><span class="sp-ft-open">' + $ftRead + '</span><span class="sp-ft-meta">' + $ftw.ToString('N0') + ' words · about ' + $ftm + ' minutes</span></summary>' + $ftBody + '</details>' }) +
      '<p class="sp-ft-credit">Text: <a href="' + (Hx ([string]$ft['url'])) + '" target="_blank" rel="noopener">' + (Hx ([string]$ft['source'])) + '</a>' + $(if ($ft['credit']) { ', ' + (Hx ([string]$ft['credit'])) } else { '' }) + '.' + $(if ([string]$ft['licence'] -match '^Quoted in part') { ' Quoted in part, for comment.' } else { '' }) + "</p></section>`n")
  }
  [void]$sb.Append('<section class="sp-sec"><h2>What followed</h2><p>' + (Hx ([string]$s['after'])) + '</p>' +
    $(if ($led.Length) { '<div class="sp-led"><h3 class="sp-led-k">What it led to</h3><div class="tih-tags">' + $led.ToString() + '</div></div>' } else { '' }) + "</section>`n")
  if ($chips.Length) { [void]$sb.Append('<section class="sp-sec"><h2>Connected</h2><div class="tih-tags">' + $chips.ToString() + "</div></section>`n") }
  if ($SPSONGS.ContainsKey([string]$s['slug'])) { [void]$sb.Append('<section class="sp-sec"><h2>In song</h2><p>Songs in History that name ' + (Hx ([string]$s['speaker'])) + ':</p><div class="tih-tags">' + (($SPSONGS[[string]$s['slug']].ToArray() | Sort-Object { [double]$_['year'] } | ForEach-Object { '<a class="tih-tag" href="/songs/' + $_['slug'] + '">' + (Hx ([string]$_['title'])) + '</a>' }) -join '') + "</div></section>`n") }
  $pv = $SPS[($si - 1 + $SPS.Count) % $SPS.Count]; $nx = $SPS[($si + 1) % $SPS.Count]
  [void]$sb.Append('<nav class="ref-prevnext" aria-label="Other speeches"><a class="prev" rel="prev" href="/speeches/' + $pv['slug'] + '"><span class="lbl">&larr; Earlier speech</span><span class="nm">' + (Hx ([string]$pv['title'])) + '</span></a><a class="next" rel="next" href="/speeches/' + $nx['slug'] + '"><span class="lbl">Later speech &rarr;</span><span class="nm">' + (Hx ([string]$nx['title'])) + "</span></a></nav>`n")
  [void]$sb.Append('<p class="enc-article-foot"><a class="enc-random-link" href="/speeches/">All great speeches &rarr;</a></p>' + "`n</article>`n</div>`n</main>`n")
  $title = [string]$s['title'] + ' (' + [string]$s['display'] + ') — Great Speeches — The Epoch Institute'
  # the snippet says what the page offers first (Nov 2026): the key passage, its setting and what followed, and the text
  # when the page carries it (in full, or in part), then the setting's first sentence
  $spOffer = 'the key passage, its setting and what followed' + $(if ($ft -and -not $ftPart) { ', with the full text' } elseif ($ft) { ', with the text' } else { '' })
  $desc = [EpochBuild.W]::Summary([string]$s['speaker'] + ', ' + [string]$s['display'] + ': ' + $spOffer + '. ' + [string]$s['before'], 155)
  $ld = $crumb[1] + ',' + (ArticleLd ([string]$s['title']) $desc $path 'Event' ([string]$s['title']) $null $null)
  $srcUrl = if ($ft) { [string]$ft['url'] } elseif ($full) { $full[0] } else { $null }
  if (-not $isPara) { $ld += ',{"@type":"Quotation","text":' + (Js ([string]$s['excerpt'])) + ',"creator":{"@type":"Person","name":' + (Js ([string]$s['speaker'])) + '}' + $(if ($srcUrl) { ',"isPartOf":{"@type":"CreativeWork","name":' + (Js ([string]$s['title'])) + ',"url":' + (Js $srcUrl) + '}' } else { '' }) + '}' }
  Emit $path (Page @{ title = $title; desc = $desc; path = $path; type = 'article'; img = $ogS; imgW = 1200; imgH = 630; ld = $ld; nav = 'speeches'; body = $sb.ToString() })
}
$crumb = Crumbs @(@('Home', '/'), @('Great Speeches', $null))
$ib = New-Object Text.StringBuilder
[void]$ib.Append('<main id="main" class="sp-page ref-page">' + "`n<div class=`"sp-wrap`">`n" + $crumb[0] + "`n")
$spWhole = @($SPS | Where-Object { $SPTXT.ContainsKey([string]$_['slug']) }).Count
$spFull = @($SPS | Where-Object { $_['full'] -and -not $SPTXT.ContainsKey([string]$_['slug']) }).Count
[void]$ib.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Great Speeches</h1><p class="ref-lede">' + $SPS.Count + ' speeches that moved history, from King Wu of Zhou to Reagan. Each gives the setting, the key passage with its source, what followed and what it led to. ' + $spWhole + ' carry their full text, and ' + $spFull + ' more link to it at a free source.</p></header>' + "`n")
foreach ($era in $SPERA.Keys) {
  $grp = @($SPS | Where-Object { [string]$_['era'] -eq $era }); if (-not $grp.Count) { continue }
  [void]$ib.Append('<section class="sp-era"><h2 class="ref-sec-title">' + $SPERA[$era] + '</h2><div class="sp-grid">')
  foreach ($s in $grp) {
    $para = ([string]$s['kind'] -eq 'paraphrase'); $por = SpPortrait $s
    [void]$ib.Append('<a class="sp-card' + $(if ($por) { ' has-pic' } else { '' }) + '" href="/speeches/' + $s['slug'] + '">' + $(if ($por) { '<span class="sp-card-pic"><img src="' + (ThumbOf $por) + '" alt="" loading="lazy" width="56" height="56"></span>' } else { '' }) + '<span class="sp-card-k">' + (Hx ([string]$s['display'])) + '</span><span class="sp-card-t">' + (Hx ([string]$s['title'])) + '</span><span class="sp-card-q">' + $(if ($para) { 'In substance: ' + (Hx ([string]$s['excerpt'])) } else { '&ldquo;' + (Hx ([string]$s['excerpt'])) + '&rdquo;' }) + '</span><span class="sp-card-by">' + (Hx ([string]$s['speaker'])) + $(if ($SPTXT.ContainsKey([string]$s['slug'])) { '<span class="sp-card-ft"> · full text</span>' } elseif ($s['full']) { '<span class="sp-card-ft"> · complete text linked</span>' } else { '' }) + '</span></a>')
  }
  [void]$ib.Append("</div></section>`n")
}
[void]$ib.Append("</div>`n</main>`n")
$title = 'Great Speeches in History: The Words That Moved the World — The Epoch Institute'
$desc = 'Speeches that moved history, from King Wu of Zhou to Reagan: the setting, the key passage, what followed, and the full text wherever it is free to print.'
Emit '/speeches/' (Page @{ title = $title; desc = $desc; path = '/speeches/'; type = 'website'; img = (Poster 'page-speeches'); imgW = 1200; imgH = 630; ld = ($crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js "$SITE/speeches/") + '}'); nav = 'speeches'; body = $ib.ToString() })
Say "great speeches: $($SPS.Count) ($spWhole with their full text, $spFull more linked to it)"
if ($spMiss.Count) { Say ("great speeches: unknown encyclopedia links " + (($spMiss | Sort-Object -Unique) -join ', ')) }

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Social ladders: /societies/<slug> and /societies/, from scripts/societies/<slug>.txt (one society each: "key: value"
# header lines, "== tier" blocks from the top of the ladder down, then "== mobility", "== women" and "== sources";
# "== checked" and NOTE: or MISSING: lines are the editor's). A tier: level (1 = top; equal levels stand side by
# side), band ($SOCBAND), name (in English), term, local (the rank's own name, shown first with the English name in
# brackets; "-" for none), share (per cent of the whole population: a range, 0, rest, or "est" and a range where no
# count survives, shown as "c. 3–6% (est.)"; the header's population may be "est" too), sharenote, firm
# (its place in the order is agreed: only these go into the Order the Ranks game), terms and people (entry slugs),
# picture (an entry slug, "-" for none; else the first person or term that has one; a rank with no fitting entry picture
# has one of its own in scripts/society-pictures.tsv), text, rise, you (Born into history) and kid (Kids mode). Writes data/societies/<slug>.json (societies.js: Born into history and Compare), ranks-data.js
# (games.js #ranks; its ?v= goes into /games as RANKS_SRC), the build:kids-ladders block of /kids and
# scripts/society-links.js (the profiles' "Social ladder" links, read by generator.html). Stops on a missing key, an
# unknown band, region, entry or profile, levels out of order, a malformed share, or numbered shares that leave
# nothing for "rest". (Its script-level names all start with soc: PowerShell's names ignore case, and $sec or $t
# would be the builder's own $SEC or a loop's $T.)
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
Say 'social ladders'
$SOCBAND = [ordered]@{ ruler = 'Ruler'; nobility = 'Nobility and officials'; religious = 'Religious and learned'; specialists = 'Soldiers, merchants and craftsmen'
  commoners = 'Free commoners'; dependent = 'Serfs and dependants'; outcast = 'Outcast groups'; enslaved = 'Enslaved' }
$SOCREG = @('Ancient Near East', 'Egypt & North Africa', 'Sub-Saharan Africa', 'Europe', 'Islamic Caliphates & Middle East', 'Central & East Asia', 'South & Southeast Asia', 'Americas', 'Oceania')
$socBad = New-Object Collections.Generic.List[string]; $SOCS = New-Object Collections.Generic.List[object]
# typographic quotes in the prose, as on the profiles (kinds/merge-kinds.ps1 Typo): ’ inside and after words, “ ” for double quotes
function SocTypo([string]$s) {
  $s = [regex]::Replace($s, "(?<=[\p{L}\p{N}])'(?=[\p{L}])", [string][char]0x2019)
  $s = [regex]::Replace($s, "(?<=s)'(?=[\s,.;:)!?]|$)", [string][char]0x2019)
  $s = [regex]::Replace($s, '(^|[\s(\[' + [char]0x2014 + [char]0x2013 + '-])"', ('$1' + [char]0x201C))
  return $s.Replace('"', [string][char]0x201D)
}
# the prose gold-linked as the day pages are (LinkDesc, with the society's years as context: two centuries either side);
# without the link tables (scratchpad runners that skip them) it is only escaped; a society's nolink entries are
# unlinked again (their text stays claimed, so nothing shorter inside it links instead)
$SOCLINK = [bool](Get-Command LinkDesc -ErrorAction SilentlyContinue); $socCtx = $null; $socNoSet = New-Object 'Collections.Generic.HashSet[string]'
$SOCUNLINK = [Text.RegularExpressions.MatchEvaluator] { param($m) if ($script:socNoSet.Contains($m.Groups[1].Value)) { $m.Groups[2].Value } else { $m.Value } }
function SocLink([string]$s) {
  if (-not $script:SOCLINK) { return (Hx $s) }
  $h = LinkDesc $s '' $script:socCtx
  if ($script:socNoSet.Count) { $h = [regex]::Replace($h, '<a class="enc-link" href="/encyclopedia/([^"]+)">([^<]*)</a>', $script:SOCUNLINK) }
  return $h
}
function SocNum([string]$s) { $v = 0.0; if ([double]::TryParse($s.Trim(), [Globalization.NumberStyles]::Float, $INV, [ref]$v)) { return $v }; return $null }
function SocEnts([string]$list, [string]$where) {   # entry slugs, comma-separated, as entries (an unknown slug is reported)
  $out = New-Object Collections.Generic.List[object]
  foreach ($x in ($list -split ',')) { $x = $x.Trim(); if (-not $x) { continue }; if ($BY.ContainsKey($x)) { $out.Add($BY[$x]) } else { $socBad.Add("$where`: no entry '$x'") } }
  return , $out
}
function SocParas($lines) {   # a section's paragraphs (blank lines between them)
  $ps = New-Object Collections.Generic.List[string]; $cur = New-Object Collections.Generic.List[string]
  foreach ($l in $lines) { if ($l.Trim()) { $cur.Add($l.Trim()) } elseif ($cur.Count) { $ps.Add($cur -join ' '); $cur.Clear() } }
  if ($cur.Count) { $ps.Add($cur -join ' ') }
  return , $ps
}
# pictures of the ranks that have no fitting entry picture (31 Oct 2026, the user: "find generalized pictures that fit the
# description"): scripts/society-pictures.tsv (slug, rank number, caption, Commons file, author, licence, crop; chosen by
# eye: period art first, else later engravings, paintings or museum pieces), images/societies/<slug>-<rank>.jpg (320 px,
# scratchpad soc2/encode-soc.ps1) with a 112 px copy in thumbs/ (scripts/make-thumbs.ps1); credited on the rank's card
$SOCPICS = @{}; $socPicUsed = @{}
foreach ($socL in [IO.File]::ReadAllLines("$Repo\scripts\society-pictures.tsv", $U8)) {
  if (-not $socL.Trim() -or $socL.StartsWith('#')) { continue }
  $socC = $socL -split "`t"; $socPk = $socC[0] + '-' + $socC[1]
  if ($socC.Count -lt 6 -or -not ($socC[2] -and $socC[3] -and $socC[5])) { $socBad.Add("scripts/society-pictures.tsv: $socPk has no caption, file or licence"); continue }
  if (-not (Test-Path "$Repo\images\societies\$socPk.jpg")) { $socBad.Add("scripts/society-pictures.tsv: no images/societies/$socPk.jpg"); continue }
  $SOCPICS[$socPk] = [pscustomobject]@{ slug = ''; img = "/images/societies/$socPk.jpg"; name = $socC[2]; gen = $true
    cr = @{ artist = $(if ($socC[4]) { $socC[4] } else { 'Unknown author' }); licence = $socC[5]; source = 'https://commons.wikimedia.org/wiki/File:' + [Uri]::EscapeDataString($socC[3].Replace(' ', '_')) } }
}
foreach ($socF in @(Get-ChildItem "$Repo\scripts\societies\*.txt" -ErrorAction SilentlyContinue | Sort-Object Name)) {
  $socW = 'scripts/societies/' + $socF.Name; $socH = @{}; $socTr = New-Object Collections.Generic.List[hashtable]; $socSec = @{}; $socCur = $null; $socBuf = $null
  foreach ($socL in [IO.File]::ReadAllLines($socF.FullName, $U8)) {
    if ($socL -match '^==\s*(\w+)\s*$') { $socSn = $Matches[1]; if ($socSn -eq 'tier') { $socCur = @{}; $socTr.Add($socCur); $socBuf = $null } else { $socCur = $null; $socBuf = New-Object Collections.Generic.List[string]; $socSec[$socSn] = $socBuf }; continue }
    if ($socL -match '^(NOTE|MISSING):') { continue }
    if ($null -ne $socBuf) { $socBuf.Add($socL); continue }
    if (-not $socL.Trim() -or $socL.StartsWith('#')) { continue }
    if ($socL -match '^(\w+):\s*(.*)$') { if ($null -ne $socCur) { $socCur[$Matches[1]] = $Matches[2].Trim() } else { $socH[$Matches[1]] = $Matches[2].Trim() }; continue }
    $socBad.Add("$socW`: cannot read '$socL'")
  }
  foreach ($socK in 'name', 'of', 'short', 'in', 'year', 'period', 'region', 'population', 'profiles', 'picture', 'kids', 'title', 'desc', 'intro') { if (-not $socH[$socK]) { $socBad.Add("$socW`: no '$socK'") } }
  if ($socH['region'] -and $SOCREG -notcontains $socH['region']) { $socBad.Add("$socW`: region '$($socH['region'])'") }
  if (([string]$socH['title']).Length -gt 70) { $socBad.Add("$socW`: a title over 70 characters") }
  if (([string]$socH['desc']).Length -gt 160) { $socBad.Add("$socW`: a desc over 160 characters") }
  if (([string]$socH['short']).Length -gt 20) { $socBad.Add("$socW`: a short name over 20 characters") }
  if ($socH['kids'] -notin 'yes', 'no') { $socBad.Add("$socW`: kids '$($socH['kids'])'") }
  $socYr = SocNum ([string]$socH['year']); if ($null -eq $socYr) { $socBad.Add("$socW`: year '$($socH['year'])'"); $socYr = 0 }
  $socProfs = @(([string]$socH['profiles'] -split ',') | ForEach-Object { $_.Trim() } | Where-Object { $_ })
  foreach ($socPn in $socProfs) { if (-not $EMPURL.ContainsKey((ProfUrl $socPn))) { $socBad.Add("$socW`: no profile '$socPn'") } }
  $socPic = $null; if ($BY.ContainsKey([string]$socH['picture'])) { $socPic = $BY[[string]$socH['picture']] } elseif ($socH['picture']) { $socBad.Add("$socW`: picture '$($socH['picture'])'") }
  # nolink: entries the prose's gold links must not go to on this page (a name inside a longer one: "Medina" in Deir
  # el-Medina, "Moses" in Moses Finley; or another age's thing: the Qing bannermen, the Atlantic slave trade)
  $socNo = @(([string]$socH['nolink'] -split ',') | ForEach-Object { $_.Trim() } | Where-Object { $_ })
  foreach ($socX in $socNo) { if (-not $BY.ContainsKey($socX)) { $socBad.Add("$socW`: nolink '$socX' is no entry") } }
  # population: "59-76 million | whose estimate, and when"; "est 4-6 million | what it rests on" where no scholar has
  # counted (31 Oct 2026, the user: estimated figures everywhere, marked as estimates, instead of "not known")
  $socPp = ([string]$socH['population']) -split '\|', 2; $socPopNote = if ($socPp.Count -gt 1) { $socPp[1].Trim() } else { '' }; $socPopLo = $null; $socPopHi = $null
  $socPop0 = $socPp[0].Trim(); $socPopEst = $false; if ($socPop0 -match '^est\s+(.+)$') { $socPopEst = $true; $socPop0 = $Matches[1].Trim() }
  if ($socPop0 -match '^([\d.,]+)\s*(?:[-–]\s*([\d.,]+))?\s*(million|thousand)?$') {
    $socMul = switch ($Matches[3]) { 'million' { 1e6 } 'thousand' { 1e3 } default { 1 } }
    $socPopLo = (SocNum ($Matches[1] -replace ',', '')) * $socMul; $socPopHi = $(if ($Matches[2]) { (SocNum ($Matches[2] -replace ',', '')) * $socMul } else { $socPopLo })
  } else { $socBad.Add("$socW`: population '$($socPp[0])' (a number, a range or est and a range)") }
  if ($socTr.Count -lt 4 -or $socTr.Count -gt 12) { $socBad.Add("$socW`: $($socTr.Count) tiers") }
  $socLast = 0; $socSum = 0.0; $socRest = 0; $socT = New-Object Collections.Generic.List[object]; $socN = 0
  foreach ($socTi in $socTr) {
    $socN++; $socTw = "$socW, tier $socN"
    foreach ($socK in 'level', 'band', 'name', 'share', 'sharenote', 'firm', 'text', 'rise', 'you', 'kid') { if (-not $socTi[$socK]) { $socBad.Add("$socTw`: no '$socK'") } }
    foreach ($socK in 'term', 'terms', 'people') { if (-not $socTi.ContainsKey($socK)) { $socBad.Add("$socTw`: no '$socK' line") } }
    $socLv = 0; if (-not [int]::TryParse([string]$socTi['level'], [ref]$socLv) -or $socLv -lt 1 -or $socLv -lt $socLast) { $socBad.Add("$socTw`: level '$($socTi['level'])' after $socLast") }; $socLast = $socLv
    if ($socTi['band'] -and -not $SOCBAND.Contains([string]$socTi['band'])) { $socBad.Add("$socTw`: band '$($socTi['band'])'") }
    if ($socTi['firm'] -notin 'yes', 'no') { $socBad.Add("$socTw`: firm '$($socTi['firm'])'") }
    if (([string]$socTi['kid']).Length -gt 140) { $socBad.Add("$socTw`: a kid line over 140 characters") }
    # share: a range from the scholarship, 0 (a ruler), rest, or "est 3-6", an estimate where no one counted (marked est.
    # wherever it is shown); "?" is no longer allowed
    $socSh = ([string]$socTi['share']).Trim(); $socLo = $null; $socHi = $null; $socEst = $false
    if ($socSh -match '^est\s+(.+)$') { $socEst = $true; $socSh = $Matches[1].Trim() }
    if ($socSh -eq 'rest') { $socRest++ } else {
      if ($socSh -match '^([\d.]+)(?:\s*[-–]\s*([\d.]+))?$') { $socLo = SocNum $Matches[1]; $socHi = $(if ($Matches[2]) { SocNum $Matches[2] } else { $socLo }) }
      if ($null -eq $socLo -or $null -eq $socHi -or $socHi -lt $socLo -or $socHi -gt 100) { $socBad.Add("$socTw`: share '$socSh' (a number, a range, rest, or est and a range)"); $socLo = $null; $socHi = $null } else { $socSum += ($socLo + $socHi) / 2 }
    }
    $socPpl = SocEnts ([string]$socTi['people']) $socTw; $socTrm = SocEnts ([string]$socTi['terms']) $socTw
    $socTp = $null
    # picture: an entry chosen by eye, '-' for none (a generic term's picture can belong to another age); else the first person or term that has one
    $socNoPic = ([string]$socTi['picture']).Trim() -eq '-'
    if ($socTi['picture'] -and -not $socNoPic) { if ($BY.ContainsKey([string]$socTi['picture']) -and $BY[[string]$socTi['picture']].img) { $socTp = $BY[[string]$socTi['picture']] } else { $socBad.Add("$socTw`: picture '$($socTi['picture'])'") } }
    if (-not $socTp -and -not $socNoPic) { foreach ($socE in $socPpl) { if ($socE.img) { $socTp = $socE; break } } }
    if (-not $socTp -and -not $socNoPic) { foreach ($socE in $socTrm) { if ($socE.img) { $socTp = $socE; break } } }
    $socPk = $socF.BaseName + '-' + $socN
    if ($SOCPICS.ContainsKey($socPk)) { $socTp = $SOCPICS[$socPk]; $socPicUsed[$socPk] = 1 }   # the rank's own picture, chosen for it, wins over a term's or person's (12 Nov 2026: entries gained pictures)
    if (-not $socTp) { $socBad.Add("$socTw`: no picture (an entry's, or a row of scripts/society-pictures.tsv)") }
    # local: the rank's own name, shown first with the English name in brackets ("-": none attested; 31 Oct 2026)
    $socLoc = ([string]$socTi['local']).Trim(); if (-not $socTi.ContainsKey('local')) { $socBad.Add("$socTw`: no 'local' line") }; if ($socLoc -eq '-') { $socLoc = '' }
    $socT.Add([pscustomobject]@{ n = $socN; lv = $socLv; band = [string]$socTi['band']; name = [string]$socTi['name']; loc = $socLoc; term = [string]$socTi['term']; share = $socSh; est = $socEst; lo = $socLo; hi = $socHi; sn = (SocTypo ([string]$socTi['sharenote'])); firm = ($socTi['firm'] -eq 'yes')
        terms = $socTrm; people = $socPpl; pic = $socTp; text = (SocTypo ([string]$socTi['text'])); rise = (SocTypo ([string]$socTi['rise'])); you = (SocTypo ([string]$socTi['you'])); kid = (SocTypo ([string]$socTi['kid'])); w = $null })
  }
  if ($socRest -gt 1) { $socBad.Add("$socW`: more than one 'rest'") }
  if ($socSum -ge 100) { $socBad.Add("$socW`: the numbered shares' midpoints add up to $socSum per cent") }
  # the rest: everyone the numbered ranks leave, itself an estimate when any of them is
  $socAnyEst = @($socT | Where-Object { $_.est }).Count -gt 0
  foreach ($st in $socT) { $st.w = $(if ($st.share -eq 'rest') { [Math]::Round(100 - $socSum, 3) } elseif ($null -ne $st.lo) { ($st.lo + $st.hi) / 2 } else { $null }); if ($st.share -eq 'rest' -and $socAnyEst) { $st.est = $true } }
  foreach ($socK in 'mobility', 'women', 'sources') { if (-not $socSec.ContainsKey($socK) -or -not (($socSec[$socK] -join '').Trim())) { $socBad.Add("$socW`: no section '$socK'") } }
  $SOCS.Add([pscustomobject]@{ slug = $socF.BaseName; name = [string]$socH['name']; of = [string]$socH['of']; short = [string]$socH['short']; in = [string]$socH['in']; year = [int]$socYr; period = [string]$socH['period']; region = [string]$socH['region']
      popLo = $socPopLo; popHi = $socPopHi; popEst = $socPopEst; popNote = $socPopNote; profiles = $socProfs; nolink = $socNo; pic = $socPic; kids = ($socH['kids'] -eq 'yes'); title = [string]$socH['title']; desc = (SocTypo ([string]$socH['desc'])); intro = (SocTypo ([string]$socH['intro'])); tiers = $socT
      mobility = @($(if ($null -ne $socSec['mobility']) { SocParas $socSec['mobility'] }) | ForEach-Object { SocTypo $_ }); women = @($(if ($null -ne $socSec['women']) { SocParas $socSec['women'] }) | ForEach-Object { SocTypo $_ })
      sources = @(foreach ($socL in $socSec['sources']) { if ($socL.Trim()) { $socL.Trim() } }) })
}
foreach ($socPk in $SOCPICS.Keys) { if (-not $socPicUsed.ContainsKey($socPk)) { $socBad.Add("scripts/society-pictures.tsv: $socPk is no rank without a picture") } }
if ($socBad.Count) { throw ('social ladders: ' + ($socBad -join '; ')) }
# by region (the profiles' order of regions), then by year
$SOCS = @($SOCS | Sort-Object @{ e = { [array]::IndexOf($SOCREG, $_.region) } }, @{ e = { $_.year } })
function SocPct([double]$v) { if ($v -lt 1) { $v.ToString('0.##', $INV) } else { $v.ToString('0.#', $INV) } }
function SocShare($t) {   # the share as words: "10–15%", "c. 3–6% (est.)", "About 86% (the rest)", "Fewer than 1 in 1,000"
  $e = if ($t.est) { ' (est.)' } else { '' }
  if ($t.share -eq 'rest') { return 'About ' + [Math]::Round($t.w) + '% (the rest' + $(if ($t.est) { ', est.' } else { '' }) + ')' }
  # "One ruler" only where the note says one (Sparta's two kings, Saint-Domingue's governor and intendant: a handful)
  if ($t.hi -eq 0) { return $(if ($t.band -eq 'ruler' -and $t.sn -match '^One\b') { 'One ruler' } else { 'A handful' }) }
  if ($t.hi -lt 0.01) { return 'Fewer than 1 in 10,000' + $e }
  if ($t.hi -lt 0.1) { return 'Fewer than 1 in 1,000' + $e }
  $c = if ($t.est) { 'c. ' } else { '' }
  if ($t.lo -eq $t.hi) { return $c + (SocPct $t.lo) + '%' + $e }
  return $c + (SocPct $t.lo) + '–' + (SocPct $t.hi) + '%' + $e
}
# a rank's name: its own word first, the English name in brackets ("Pipiltin (Nobles)"); one name where they are the
# same word ("Shōgun", "Bourgeoisie") or no word of its own is attested
function SocFold([string]$s) { ([regex]::Replace($s.Normalize([Text.NormalizationForm]::FormD), '\p{Mn}', '')).ToLowerInvariant() -replace '^the\s+', '' -replace '[^a-z]', '' }
function SocOne($t) { if (-not $t.loc) { return $true }; $a = SocFold $t.loc; $b = SocFold $t.name; return ($a -eq $b -or "${a}s" -eq $b -or $a -eq "${b}s") }
function SocTitle($t) { if (-not $t.loc) { $t.name } elseif (SocOne $t) { $t.loc } else { $t.loc + ' (' + $t.name + ')' } }
# a hyphenated word of a rank's name stays on one line ("al-dhimma", "governor-general"): the user wants no word broken
function SocNw([string]$h) { [regex]::Replace($h, '[^\s<>()]*\w-\w[^\s<>()]*', '<span class="soc-nw">$0</span>') }
function SocTitleHtml($t) {
  if (-not $t.loc) { return '<span class="soc-loc">' + (SocNw (Hx $t.name)) + '</span>' }
  if (SocOne $t) { return '<span class="soc-loc">' + (SocNw (Hx $t.loc)) + '</span>' }
  return '<span class="soc-loc">' + (SocNw (Hx $t.loc)) + '</span> <span class="soc-en">(' + (SocNw (Hx $t.name)) + ')</span>'
}
function SocOtherTerms($t) {   # the term line without the word already shown as the title
  if (-not $t.loc) { return $t.term }
  $f = SocFold $t.loc
  return ((@(([string]$t.term -split '[;,]') | ForEach-Object { $_.Trim() } | Where-Object { $_ -and (SocFold ($_ -replace '\([^)]*\)', '')) -ne $f })) -join ', ')
}
function SocYear([int]$y) { if ($y -lt 0) { "$(-$y) BCE" } else { "$y" } }
function SocPicOf($e) { if ($e -and $e.img) { ThumbOf $e.img } else { '' } }
function SocCredit($e) {   # "Author · licence" of a rank's picture (an entry's credit, or its row of society-pictures.tsv)
  if (-not $e -or -not $e.cr) { return '' }
  return ((@([Net.WebUtility]::HtmlDecode([string]$e.cr['artist']), [string]$e.cr['licence']) | Where-Object { $_ }) -join ' · ')
}
function SocPicCredit($e) {   # the credit line of a picture that is no entry's (an entry's credit is on its own page)
  if (-not $e -or -not $e.gen) { return '' }
  return ''   # its credit is on /credits/ladders (6 Dec 2026)
}
function SocJson($s) {   # data/societies/<slug>.json: what Born into history and Compare need
  $ts = foreach ($t in $s.tiers) {
    '{"n":' + $t.n + ',"lv":' + $t.lv + ',"band":' + (Js $t.band) + ',"name":' + (Js $t.name) + $(if ($t.loc -and -not (SocOne $t)) { ',"loc":' + (Js $t.loc) } elseif ($t.loc) { ',"loc":' + (Js $t.loc) + ',"one":1' } else { '' }) + ',"term":' + (Js (SocOtherTerms $t)) + ',"lbl":' + (Js (SocShare $t)) +
      ',"w":' + $(if ($null -eq $t.w) { 'null' } else { $t.w.ToString('0.#####', $INV) }) + ',"firm":' + $(if ($t.firm) { 1 } else { 0 }) + $(if ($t.est) { ',"est":1' } else { '' }) + ',"pic":' + (Js (SocPicOf $t.pic)) +
      ',"you":' + (Js $t.you) + ',"kid":' + (Js $t.kid) + ',"rise":' + (Js $t.rise) + ',"why":' + (Js ([EpochBuild.W]::FirstSentence($t.text, 220))) +
      ',"people":[' + ((@(foreach ($e in $t.people) { '[' + (Js $e.slug) + ',' + (Js $e.name) + ']' })) -join ',') + ']}'
  }
  '{"slug":' + (Js $s.slug) + ',"name":' + (Js $s.name) + ',"title":' + (Js $s.title) + ',"of":' + (Js $s.of) + ',"short":' + (Js $s.short) + ',"in":' + (Js $s.in) + ',"year":' + $s.year + ',"yl":' + (Js (SocYear $s.year)) +
    ',"period":' + (Js $s.period) + ',"region":' + (Js $s.region) + ',"pop":' + $(if ($null -ne $s.popLo) { '[' + $s.popLo.ToString('0', $INV) + ',' + $s.popHi.ToString('0', $INV) + ']' } else { 'null' }) + $(if ($s.popEst) { ',"popEst":1' } else { '' }) +
    ',"img":' + (Js (SocPicOf $s.pic)) + ',"tiers":[' + ($ts -join ',') + ']}'
}
function SocLadder($s) {   # the pyramid: rows by level (equal levels side by side), "By rank" or "To scale"
  $lvs = @($s.tiers | ForEach-Object { $_.lv } | Select-Object -Unique); $nRows = $lvs.Count
  $sb = New-Object Text.StringBuilder; [void]$sb.Append('<ol class="soc-pyr" data-scale="0">')
  for ($r = 0; $r -lt $nRows; $r++) {
    $row = @($s.tiers | Where-Object { $_.lv -eq $lvs[$r] }); $rw = if ($nRows -le 1) { 100 } else { 24 + [Math]::Round(76 * $r / ($nRows - 1)) }
    [void]$sb.Append('<li class="soc-row" style="--rw:' + $rw + '%;--k:' + $r + '">')
    foreach ($t in $row) {
      $sw = if ($null -eq $t.w) { 0 } else { [Math]::Max(0.4, [Math]::Min(100, $t.w)) }
      [void]$sb.Append('<a class="soc-bar soc-b-' + $t.band + $(if ($t.est) { ' soc-est' } else { '' }) + '" href="#rank-' + $t.n + '" style="--sw:' + $sw.ToString('0.##', $INV) + '%"><span class="soc-bar-n">' + (SocTitleHtml $t) + '</span><span class="soc-bar-s">' + (Hx (SocShare $t)) + '</span></a>')
    }
    [void]$sb.Append('</li>')
  }
  return $sb.Append('</ol>').ToString()
}
function SocChips($t) {
  $c = New-Object Text.StringBuilder
  foreach ($e in $t.people) { [void]$c.Append('<a class="tih-tag enc-link" href="/encyclopedia/' + $e.slug + '">' + (Hx $e.name) + '</a>') }
  foreach ($e in $t.terms) { [void]$c.Append('<a class="tih-tag enc-link" href="/encyclopedia/' + $e.slug + '">' + (Hx $e.name) + '</a>') }
  if ($c.Length) { '<div class="tih-tags">' + $c.ToString() + '</div>' } else { '' }
}
function SocCard($s) {   # a ladder as a card on /societies/
  '<a class="soc-card" href="/societies/' + $s.slug + '">' + $(if ($s.pic -and $s.pic.img) { '<span class="soc-card-pic"><img src="' + (ThumbOf $s.pic.img) + '" alt="" loading="lazy" width="64" height="64"></span>' } else { '<span class="soc-card-pic">' + (PhSpan ([pscustomobject]@{ type = 'group'; conflict = $false })) + '</span>' }) +
    '<span class="soc-card-b"><span class="soc-card-k">' + (Hx $s.period) + '</span><span class="soc-card-t">' + (Hx $s.of) + '</span><span class="soc-card-r">' + (Hx ((SocTitle $s.tiers[0]) + ' to ' + (SocTitle $s.tiers[$s.tiers.Count - 1]))) + ' · ' + $s.tiers.Count + ' ranks</span></span></a>'
}
function SocOptions([string]$except, [string]$sel) {   # the choices of a society picker: every other ladder, by region
  $o = New-Object Text.StringBuilder
  foreach ($rg in $SOCREG) {
    $grp = @($SOCS | Where-Object { $_.region -eq $rg -and $_.slug -ne $except }); if (-not $grp.Count) { continue }
    [void]$o.Append('<optgroup label="' + (Hx $rg) + '">'); foreach ($x in $grp) { [void]$o.Append('<option value="' + $x.slug + '"' + $(if ($x.slug -eq $sel) { ' selected' } else { '' }) + '>' + (Hx $x.short) + '</option>') }; [void]$o.Append('</optgroup>')
  }
  $o.ToString()
}
New-Item -ItemType Directory -Force "$Repo\data\societies", "$Repo\societies" | Out-Null
$SOCV = @{}; $socAll = New-Object Text.StringBuilder
foreach ($so in $SOCS) { $socJs = SocJson $so; [void]$socAll.Append($socJs); $SOCV[$so.slug] = [EpochBuild.W]::Sha1($socJs).Substring(0, 10); if ([EpochBuild.W]::WriteIfChanged("$Repo\data\societies\$($so.slug).json", $socJs)) { $NWRITE++ } }
foreach ($socF in @(Get-ChildItem "$Repo\data\societies\*.json" -ErrorAction SilentlyContinue)) { if (-not $SOCV.ContainsKey($socF.BaseName)) { Remove-Item $socF.FullName } }
$SOCJSV = [EpochBuild.W]::Sha1([IO.File]::ReadAllText("$Repo\societies.js", $U8)).Substring(0, 8)
for ($socI = 0; $socI -lt $SOCS.Count; $socI++) {
  $so = $SOCS[$socI]; $path = '/societies/' + $so.slug; $socTt = $so.title -split ':\s*', 2; $socCtx = @(($so.year - 200), ($so.year + 200))
  # the prose is linked with the encyclopedia's patterns, compiled only in full builds: -SkipEntries keeps the pages as
  # they are (31 Oct 2026: it had rewritten all 30 without their gold links)
  if (($SkipEntries -or -not $SOCLINK) -and (Test-Path "$Repo\societies\$($so.slug)")) { $WROTE[(Join-Path $Repo ('societies\' + $so.slug)).ToLowerInvariant()] = 1; $SMNEW[$path] = if ($SM.ContainsKey($path)) { $SM[$path] } else { @('', $TODAY) }; continue }
  $socNoSet.Clear(); foreach ($socX in $so.nolink) { [void]$socNoSet.Add($socX) }
  $crumb = Crumbs @(@('Home', '/'), @('Social Ladders', '/societies/'), @($so.short, $null))
  $sb = New-Object Text.StringBuilder(30000)
  [void]$sb.Append('<main id="main" class="soc-page ref-page">' + "`n<div class=`"soc-wrap`">`n" + $crumb[0] + "`n<article class=`"soc-view`">`n")
  [void]$sb.Append('<header class="soc-head"><p class="featured-region">Social ladder · ' + (Hx $so.period) + '</p><h1 class="soc-title">' + (Hx $socTt[0]) + '</h1>' + $(if ($socTt.Count -gt 1) { '<p class="soc-sub">' + (Hx $socTt[1]) + '</p>' } else { '' }) + "</header>`n")
  $socFig = ''
  if ($so.pic -and $so.pic.img) {
    $socCr = $so.pic.cr; $socLic = if ($socCr) { [string]$socCr['licence'] } else { '' }
    $socFig = '<figure class="soc-fig"><a href="/encyclopedia/' + $so.pic.slug + '"><img src="' + $so.pic.img + '" alt="' + (Hx $so.pic.name) + '"></a><figcaption><a href="/encyclopedia/' + $so.pic.slug + '">' + (Hx $so.pic.name) + '</a>' +
      '</figcaption></figure>'
  }
  $socPopTxt = if ($so.popLo -ge 1e6) { (Hx $(if ($so.popLo -eq $so.popHi) { ($so.popLo / 1e6).ToString('0.#', $INV) } else { ($so.popLo / 1e6).ToString('0.#', $INV) + '–' + ($so.popHi / 1e6).ToString('0.#', $INV) })) + ' million' } else { (Hx $(if ($so.popLo -eq $so.popHi) { $so.popLo.ToString('N0', $INV) } else { $so.popLo.ToString('N0', $INV) + '–' + $so.popHi.ToString('N0', $INV) })) }
  if ($so.popEst) { $socPopTxt = 'c. ' + $socPopTxt + ' (est.)' }
  [void]$sb.Append('<div class="soc-intro">' + $socFig + '<p class="soc-lede">' + (SocLink $so.intro) + '</p>' +
    '<p class="soc-facts"><span><b>Period</b> ' + (Hx $so.period) + '</span><span><b>People</b> ' + $socPopTxt + '</span><span><b>Ranks</b> ' + $so.tiers.Count + '</span>' +
    $(if ($so.profiles.Count) { '<span><b>Profile</b> ' + ((@($so.profiles | ForEach-Object { '<a href="' + (ProfUrl $_) + '">' + (Hx $_) + '</a>' })) -join ', ') + '</span>' } else { '' }) + "</p></div>`n")
  # the ladder, then a card for each rank
  [void]$sb.Append('<section class="soc-ladder-sec" aria-labelledby="soc-ladder-t"><div class="soc-ladder-head"><h2 class="ref-sec-title" id="soc-ladder-t">The ladder</h2>' +
    '<div class="soc-scale" role="group" aria-label="How to draw the ladder"><button type="button" class="soc-scale-btn" data-scale="0" aria-pressed="true">By rank</button><button type="button" class="soc-scale-btn" data-scale="1" aria-pressed="false">To scale</button></div></div>' +
    (SocLadder $so) + '<p class="soc-scale-note">By rank, the ladder is drawn as a pyramid. To scale, each bar is as wide as that rank&#8217;s share of the people. Shares marked est. are estimates where no count survives; their boxes and bars are dashed.</p>' + "</section>`n")
  [void]$sb.Append('<button type="button" class="kd-story soc-kd-open">Read the whole story</button>' + "`n<section class=`"soc-ranks`" aria-label=`"The ranks, from the top`">")
  foreach ($st in $so.tiers) {
    [void]$sb.Append('<article class="soc-rank soc-b-' + $st.band + '" id="rank-' + $st.n + '">' +
      $(if ($st.pic.gen) { '<span class="soc-rank-pic" aria-hidden="true"><img src="' + (ThumbOf $st.pic.img) + '" alt="" loading="lazy" width="88" height="88"></span>' } else { '<a class="soc-rank-pic" href="/encyclopedia/' + $st.pic.slug + '" tabindex="-1" aria-hidden="true"><img src="' + (ThumbOf $st.pic.img) + '" alt="" loading="lazy" width="88" height="88"></a>' }) +
      '<div class="soc-rank-b"><p class="soc-rank-k"><span>' + (Hx $SOCBAND[$st.band]) + '</span> · <span>' + (Hx (SocShare $st)) + '</span></p>' +
      '<h3 class="soc-rank-t">' + (SocTitleHtml $st) + '</h3>' + $(if (SocOtherTerms $st) { '<p class="soc-term">' + (SocNw (Hx (SocOtherTerms $st))) + '</p>' } else { '' }) +
      '<p class="soc-kid">' + (Hx $st.kid) + '</p>' +
      '<div class="soc-more"><p class="soc-text">' + (SocLink $st.text) + '</p><p class="soc-rise"><b>Moving in or out.</b> ' + (SocLink $st.rise) + '</p><p class="soc-sn"><b>How many?</b> ' + (Hx $st.sn) + '</p>' + (SocChips $st) + '</div>' + (SocPicCredit $st.pic) + '</div></article>')
  }
  [void]$sb.Append("</section>`n")
  # Born into history: societies.js draws a rank from the data below
  [void]$sb.Append('<section class="soc-born" id="born" aria-labelledby="soc-born-t"><h2 class="ref-sec-title" id="soc-born-t">Born into history</h2><p class="soc-born-lede">Where would you have stood? Chance places you on the ladder, as birth placed most people: weighted by how many each rank held.</p>' +
    '<button type="button" class="soc-born-btn" data-born="' + $so.slug + '">Be born in ' + (Hx $so.in) + '</button><div class="soc-born-out" aria-live="polite"></div></section>' + "`n")
  [void]$sb.Append('<section class="soc-sec"><h2 class="ref-sec-title">Moving up and down</h2>' + ((@($so.mobility | ForEach-Object { '<p>' + (SocLink $_) + '</p>' })) -join '') + "</section>`n")
  [void]$sb.Append('<section class="soc-sec"><h2 class="ref-sec-title">Women on the ladder</h2>' + ((@($so.women | ForEach-Object { '<p>' + (SocLink $_) + '</p>' })) -join '') + "</section>`n")
  [void]$sb.Append('<section class="soc-sec soc-cmp-sec"><h2 class="ref-sec-title">Compare with another society</h2><form class="soc-cmp-form" action="/societies/" method="get"><input type="hidden" name="a" value="' + $so.slug + '"><label class="soc-cmp-lbl" for="soc-cmp-b">' + (Hx $so.short) + ' and</label><select id="soc-cmp-b" name="b">' + (SocOptions $so.slug '') + '</select><button type="submit">Compare</button></form></section>' + "`n")
  # Test yourself: which rank stood highest or lowest, which rank went by a name of its period, which rank a person held
  $tyS = 'ty-soc-' + $so.slug; $socQ = New-Object Collections.Generic.List[object]
  $socByLv = @{}; foreach ($st in $so.tiers) { if ($st.firm -and -not $socByLv.ContainsKey($st.lv)) { $socByLv[$st.lv] = $st } }
  $socDist = @($socByLv.Values | Sort-Object lv)
  if ($socDist.Count -ge 4) {   # the highest of four agreed ranks; with five or more, also the lowest of four
    $socOrd = @(TyShuffle $socDist ($tyS + '-h') | Select-Object -First 4 | Sort-Object lv)
    $socQ.Add((TyQ ('Which of these ranks stood highest in ' + $so.of + '?') '' (SocTitle $socOrd[0]) @($socOrd[1..3] | ForEach-Object { SocTitle $_ }) ('From the top: ' + ((@($socOrd | ForEach-Object { SocTitle $_ })) -join ', then ') + '.') ('#rank-' + $socOrd[0].n) ($tyS + '-oh')))
    if ($socDist.Count -ge 5) {
      $socOrd = @(TyShuffle $socDist ($tyS + '-l') | Select-Object -First 4 | Sort-Object lv)
      $socQ.Add((TyQ ('Which of these ranks stood lowest in ' + $so.of + '?') '' (SocTitle $socOrd[3]) @($socOrd[0..2] | ForEach-Object { SocTitle $_ }) ('From the top: ' + ((@($socOrd | ForEach-Object { SocTitle $_ })) -join ', then ') + '.') ('#rank-' + $socOrd[3].n) ($tyS + '-ol')))
    }
  }
  foreach ($st in @(TyShuffle @($so.tiers | Where-Object { $_.term -and $_.term -notmatch '[,(]' -and $_.term.Length -le 30 }) ($tyS + '-t') | Select-Object -First 2)) {
    $socWrong = @(TyShuffle @($so.tiers | Where-Object { $_.n -ne $st.n } | ForEach-Object { $_.name }) ($tyS + '-t' + $st.n) | Select-Object -First 3)
    if ($socWrong.Count -eq 3) { $socQ.Add((TyQ ('Which rank was known as ' + [char]0x201C + $st.term + [char]0x201D + '?') '' $st.name $socWrong ($st.term + ': ' + $st.name + '. ' + [EpochBuild.W]::FirstSentence($st.text, 200)) ('#rank-' + $st.n) ($tyS + '-o' + $st.n))) }
  }
  foreach ($st in @(TyShuffle @($so.tiers | Where-Object { $_.people.Count }) ($tyS + '-p') | Select-Object -First 1)) {
    $socE = $st.people[0]; $socWrong = @(TyShuffle @($so.tiers | Where-Object { $_.n -ne $st.n -and $_.lv -ne $st.lv } | ForEach-Object { SocTitle $_ }) ($tyS + '-p' + $st.n) | Select-Object -First 3)
    if ($socWrong.Count -eq 3) { $socQ.Add((TyQ ('Which rank did ' + $socE.name + ' belong to?') '' (SocTitle $st) $socWrong ($socE.name + ': ' + (SocTitle $st) + '.') ('/encyclopedia/' + $socE.slug) ($tyS + '-q' + $st.n))) }
  }
  [void]$sb.Append((TySection $socQ ('the ladder of ' + $so.of)))
  [void]$sb.Append('<section class="soc-sec"><h2 class="ref-sec-title">Sources and further reading</h2><ul class="essay-refs">' + ((@($so.sources | ForEach-Object { '<li>' + (Hx $_) + '</li>' })) -join '') + '</ul>' +
    '<p class="soc-method">The shares are of the whole population, children included. Where a scholar has counted or estimated a rank, its share follows that work, named on the rank; where no count survives, the share is an estimate, marked est. and drawn dashed, made from what the rank was and did, from related figures and from the same rank in comparable societies, and its note says what it rests on. ' + $(if ($so.popNote) { 'Population: ' + (Hx $so.popNote) + '.' } else { '' }) + "</p></section>`n")
  [void]$sb.Append((CiteBox ('Social Hierarchy of ' + $so.of) ($SITE + $path) 'Social Ladders'))
  $pv = $SOCS[($socI - 1 + $SOCS.Count) % $SOCS.Count]; $nx = $SOCS[($socI + 1) % $SOCS.Count]
  [void]$sb.Append('<nav class="ref-prevnext" aria-label="Other ladders"><a class="prev" rel="prev" href="/societies/' + $pv.slug + '"><span class="lbl">&larr; Previous ladder</span><span class="nm">' + (Hx $pv.of) + '</span></a><a class="next" rel="next" href="/societies/' + $nx.slug + '"><span class="lbl">Next ladder &rarr;</span><span class="nm">' + (Hx $nx.of) + "</span></a></nav>`n")
  [void]$sb.Append('<p class="enc-article-foot"><a class="enc-random-link" href="/societies/">All social ladders &rarr;</a></p>' + "`n</article>`n</div>`n</main>`n")
  [void]$sb.Append('<script type="application/json" id="soc-data">' + (SocJson $so).Replace('</', '<\/') + "</script>`n<script src=`"/societies.js?v=$SOCJSV`" defer></script>")
  $ogS = Poster ('society-' + $so.slug); $isz = if ($so.pic -and $so.pic.img) { ImgSize $so.pic.img } else { $null }
  $ld = $crumb[1] + ',' + (ArticleLd ('Social Hierarchy of ' + $so.of) $so.desc $path 'Thing' ('Social hierarchy of ' + $so.of) $null $null)
  Emit $path (Page @{ title = ($so.title + ' — The Epoch Institute'); desc = $so.desc; path = $path; type = 'article'; img = $(if ($ogS) { $ogS } elseif ($isz) { $so.pic.img }); imgW = $(if ($ogS) { 1200 } elseif ($isz) { $isz[0] }); imgH = $(if ($ogS) { 630 } elseif ($isz) { $isz[1] }); ld = $ld; nav = 'societies'; body = $sb.ToString() })
}
# /societies/: Born into history anywhere, Compare, and the ladders by region
$crumb = Crumbs @(@('Home', '/'), @('Social Ladders', $null))
$ib = New-Object Text.StringBuilder
[void]$ib.Append('<main id="main" class="soc-page ref-page">' + "`n<div class=`"soc-wrap soc-wrap-wide`">`n" + $crumb[0] + "`n")
[void]$ib.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Social Ladders</h1><p class="ref-lede">How ' + $SOCS.Count + ' societies ranked their people, from the ruler down to the enslaved: who stood where, how many they were, what each rank could do, and how people rose or fell.</p></header>' + "`n")
[void]$ib.Append('<section class="soc-born soc-born-any" id="born" aria-labelledby="soc-born-t"><h2 class="ref-sec-title" id="soc-born-t">Born into history</h2><p class="soc-born-lede">Where would you have stood? Choose a society, or let chance choose one, and be born into it: the rank is drawn by how many people each one held.</p>' +
  '<div class="soc-born-ctl"><label class="sr-only" for="soc-born-pick">Society</label><select id="soc-born-pick"><option value="">Anywhere, any time</option>' + (SocOptions '' '') + '</select><button type="button" class="soc-born-btn" data-born="">Be born</button></div><div class="soc-born-out" aria-live="polite"></div></section>' + "`n")
$socA = if (@($SOCS | Where-Object { $_.slug -eq 'ancient-rome' }).Count) { 'ancient-rome' } else { $SOCS[0].slug }; $socB = if (@($SOCS | Where-Object { $_.slug -eq 'mughal-empire' }).Count) { 'mughal-empire' } else { $SOCS[$SOCS.Count - 1].slug }
[void]$ib.Append('<section class="soc-cmp" id="compare" aria-labelledby="soc-cmp-t"><h2 class="ref-sec-title" id="soc-cmp-t">Compare two societies</h2><p class="soc-born-lede">Two ladders side by side, their ranks lined up by kind: rulers with rulers, nobles with nobles, the enslaved with the enslaved.</p>' +
  '<form class="soc-cmp-form" action="/societies/" method="get"><label class="sr-only" for="soc-cmp-a">First society</label><select id="soc-cmp-a" name="a">' + (SocOptions '' $socA) + '</select><span class="soc-cmp-and">and</span><label class="sr-only" for="soc-cmp-b">Second society</label><select id="soc-cmp-b" name="b">' + (SocOptions '' $socB) + '</select><button type="submit">Compare</button></form><div class="soc-cmp-out" aria-live="polite"></div></section>' + "`n")
foreach ($socRg in $SOCREG) {
  $socGrp = @($SOCS | Where-Object { $_.region -eq $socRg }); if (-not $socGrp.Count) { continue }
  [void]$ib.Append('<section class="soc-region"><h2 class="ref-sec-title">' + (Hx $socRg) + '</h2><div class="soc-grid">' + ((@($socGrp | ForEach-Object { SocCard $_ })) -join '') + "</div></section>`n")
}
[void]$ib.Append('<section class="soc-sec soc-howto"><h2 class="ref-sec-title">How to read the ladders</h2><p>Each ladder runs from the top of its society to the bottom, by rank in law and honour rather than by wealth alone: a rich Roman freedman still stood below the freeborn. Every rank has a share of the whole population, children included: from the scholarship where scholars have counted or estimated one, and otherwise an estimate, marked est. and drawn dashed, made from related figures and from the same rank in comparable societies. To compare societies, every rank is also placed in one of eight broad kinds: ' + (Hx ((@($SOCBAND.Values | ForEach-Object { $_.ToLowerInvariant() })) -join ', ')) + '.</p></section>' + "`n")
[void]$ib.Append("</div>`n</main>`n<script type=`"application/json`" id=`"soc-index`">[" + ((@($SOCS | ForEach-Object { '[' + (Js $_.slug) + ',' + (Js $_.short) + ',' + (Js $_.in) + ',' + (Js $SOCV[$_.slug]) + ']' })) -join ',') + "]</script>`n<script src=`"/societies.js?v=$SOCJSV`" defer></script>")
$title = 'Social Hierarchies in History: From Emperors to the Enslaved — The Epoch Institute'
$desc = 'The social ladders of ' + $SOCS.Count + ' societies, from Rome and the Mughals to feudal Europe and the Aztecs: every rank, how many it held, and how people rose or fell.'
Emit '/societies/' (Page @{ title = $title; desc = $desc; path = '/societies/'; type = 'website'; img = (Poster 'page-societies'); imgW = 1200; imgH = 630; ld = ($crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js "$SITE/societies/") + '}'); nav = 'societies'; body = $ib.ToString() })
# the Order the Ranks game: each society's agreed ranks, one per level (games.js deals four to six of them)
$socRk = foreach ($so in $SOCS) {
  $socRb = [ordered]@{}; foreach ($st in $so.tiers) { if ($st.firm -and -not $socRb.Contains([string]$st.lv)) { $socRb[[string]$st.lv] = $st } }
  if ($socRb.Count -lt 4) { continue }
  '[' + (Js $so.slug) + ',' + (Js $so.short) + ',' + (Js $so.of) + ',' + $(if ($so.kids) { 1 } else { 0 }) + ',[' + ((@($socRb.Values | ForEach-Object { '[' + (Js (SocTitle $_)) + ',' + (Js (SocOtherTerms $_)) + ',' + $_.lv + ',' + (Js ([EpochBuild.W]::FirstSentence($_.text, 200))) + ',' + (Js $_.kid) + ',' + (Js (SocPicOf $_.pic)) + ',' + $_.n + ',' + (Js (SocCredit $_.pic)) + ',' + (Js $(if ($_.pic -and $_.pic.cr) { [string]$_.pic.cr['source'] } else { '' })) + ']' })) -join ',') + ']]'
}
$rkText = "// ranks-data.js - written by scripts/build-pages.ps1 from scripts/societies/. Do not edit. The Order the Ranks game:`n// [slug, short name, of, for Kids mode, [[rank (its own name, the English one in brackets), its other words, level, why, line for children, picture, rank number,`n// picture credit, its source]]], firm ranks only.`nvar GAME_RANKS = [`n" + ($socRk -join ",`n") + "`n];`n"
if ([EpochBuild.W]::WriteIfChanged("$Repo\ranks-data.js", $rkText)) { $NWRITE++ }
$RANKSV = [EpochBuild.W]::Sha1($rkText).Substring(0, 10)
$t = [IO.File]::ReadAllText("$Repo\games", $U8); $t2 = [regex]::Replace($t, "var RANKS_SRC = '/ranks-data\.js\?v=[^']*';", "var RANKS_SRC = '/ranks-data.js?v=$RANKSV';"); if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\games", $t2)) { $NWRITE++ }
# the profiles' links to their ladders (generator.html reads it: a link at the end of the Socioeconomy section)
$socLk = [ordered]@{}; foreach ($so in $SOCS) { foreach ($socPn in $so.profiles) { if (-not $socLk.Contains($socPn)) { $socLk[$socPn] = New-Object Collections.Generic.List[string] }; $socLk[$socPn].Add('[' + (Js ('/societies/' + $so.slug)) + ',' + (Js $so.of) + ']') } }
$slText = "// scripts/society-links.js - written by scripts/build-pages.ps1. Do not edit. Read by generator.html: each profile's social ladders.`nvar SOCIETY_LINKS = {`n" + ((@($socLk.Keys | ForEach-Object { (Js $_) + ':[' + ($socLk[$_] -join ',') + ']' })) -join ",`n") + "`n};`n"
if ([EpochBuild.W]::WriteIfChanged("$Repo\scripts\society-links.js", $slText)) { $NWRITE++ }
# the Kids corner: "Who was who?", the simple ladders of the societies marked for children
$socKl = New-Object Text.StringBuilder
foreach ($so in @($SOCS | Where-Object { $_.kids })) {
  $socLvs = @($so.tiers | ForEach-Object { $_.lv } | Select-Object -Unique); $socRows = foreach ($socLv in $socLvs) { @($so.tiers | Where-Object { $_.lv -eq $socLv })[0] }
  [void]$socKl.Append('<article class="kc-ladder"><h3 class="kc-ladder-t"><a href="/societies/' + $so.slug + '">' + (Hx $so.of) + '</a></h3><ol class="kc-ladder-l">' +
    ((@($socRows | ForEach-Object { $socK2 = [array]::IndexOf(@($socRows), $_) + 1; '<li>' + $(if ($_.pic) { '<img src="' + (ThumbOf $_.pic.img) + '" alt="" loading="lazy" width="44" height="44">' } else { '<span class="kc-rung" aria-hidden="true">' + $socK2 + '</span>' }) + '<span><b>' + (Hx (SocTitle $_)) + '</b> ' + (Hx $_.kid) + '</span></li>' })) -join '') + '</ol></article>')
}
if ([IO.File]::ReadAllText("$Repo\kids", $U8).Contains('<!-- build:kids-ladders -->')) { SetBlock "$Repo\kids" 'kids-ladders' $socKl.ToString() }
Say ("social ladders: {0} societies, {1} ranks; {2} in the Order the Ranks game, {3} for children" -f $SOCS.Count, (($SOCS | ForEach-Object { $_.tiers.Count } | Measure-Object -Sum).Sum), @($socRk).Count, @($SOCS | Where-Object { $_.kids }).Count)

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Songs in History: /songs/<slug> and /songs/, from $SONGS (read before the entry pages: scripts/songs/make-data.js
# joins scripts/songs/<slug>.txt, data/song-texts/<slug>.json and the checked performances of scripts/songs/videos.tsv).
# A song's page: who made it, where and in what language, its story and meaning, its words (only where they are in the
# public domain: imported, never typed) in the original, romanized and in English, line by line where the three have
# the same shape, a performance (YouTube's player loads only when the reader presses play: songs.js), the songs it
# led to and came from, the people, places and events it names, sources. The prose is gold-linked as the ladders' is.
# (Script-level names start with song: PowerShell's names ignore case.)
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
Say 'songs in history'
$SONGTYPE = [ordered]@{ sacred = 'Sacred'; lament = 'Lament'; celebration = 'Celebration'; love = 'Love song'; lullaby = 'Lullaby'; work = 'Work song'; war = 'War and march'
  anthem = 'Anthem'; protest = 'Protest and freedom'; ballad = 'Ballad'; epic = 'Epic'; dance = 'Dance' }
$SONGERA = [ordered]@{ ancient = 'The ancient world'; medieval = 'The medieval world'; earlymodern = 'The early modern world'; revolutions = 'The age of revolutions'; nineteenth = 'The nineteenth century'; twentieth = 'The early twentieth century'; postwar = 'The world since 1945' }
$SONGRTL = @('he', 'hbo', 'ar', 'fa', 'ur', 'yi', 'syc', 'arc')
$SONGSITE = @{ pg = 'Project Gutenberg'; etcsl = 'the Electronic Text Corpus of Sumerian Literature (ETCSL)' }
$songProf = New-Object 'Collections.Generic.HashSet[string]'; foreach ($em in $EMPS) { [void]$songProf.Add([string]$em['name']) }
$songJsV = [EpochBuild.W]::Sha1([IO.File]::ReadAllText("$Repo\songs.js", $U8)).Substring(0, 8)
$SONGLINK = [bool](Get-Command LinkDesc -ErrorAction SilentlyContinue)
function SongLink([string]$s, $ctx) { if ($script:SONGLINK) { LinkDesc $s '' $ctx } else { Hx $s } }
function SongTypes($sg) { (@($sg['types']) | ForEach-Object { $SONGTYPE[[string]$_] }) -join ' · ' }
function SongLang($sg) { $l = @($sg['langs']); if ($l.Count) { [string]$l[0]['code'] } else { '' } }
# a name the song gives, as a chip: its profile, else the one entry of that name, else plain
function SongChip([string]$n) {
  if ($songProf.Contains($n)) { return '<a class="tih-tag tih-tag-profile" href="' + (ProfUrl $n) + '">' + (Hx $n) + '</a>' }
  $sl = SongEnt $n; if ($sl) { return '<a class="tih-tag enc-link" href="/encyclopedia/' + $sl + '">' + (Hx $n) + '</a>' }
  return '<span class="tih-tag sg-tag-plain">' + (Hx $n) + '</span>'
}
function SongSrcName([string]$site) { if ($SONGSITE.ContainsKey($site)) { $SONGSITE[$site] } elseif ($site -like 'w-*') { 'Wikipedia' } else { 'Wikisource' } }
# the words: the parts with the original's shape side by side, line by line (original, romanized, English); a part of
# another shape as a block of its own. Long texts show their first stanzas and fold the rest.
function SongLines($st, [string]$cls, [string]$attr) { (@($st) | ForEach-Object { '<span class="' + $cls + '"' + $attr + '>' + (Hx ([string]$_)) + '</span>' }) }
# heads: {stanza index: title} for texts that gather several pieces (the Llibre Vermell's songs), over the leading block only
function SongBlock($parts, $keys, $labels, $attrs, [int]$total, $heads) {
  $sb = New-Object Text.StringBuilder; $n = @($keys).Count
  $cls = @{ orig = 'sg-o'; rom = 'sg-r'; en = 'sg-e' }
  [void]$sb.Append('<div class="sg-lyrics sg-cols-' + $n + '"><div class="sg-colhead" aria-hidden="true">' + ((@($keys) | ForEach-Object { '<span class="' + $cls[$_] + '">' + (Hx $labels[$_]) + '</span>' }) -join '') + '</div>')
  $stz = @($parts[@($keys)[0]]['stanzas']); $shown = 0; $folded = $false
  for ($i = 0; $i -lt $stz.Count; $i++) {
    if (-not $folded -and $total -gt 40 -and $shown -ge 16) { [void]$sb.Append('<details class="sg-more"><summary>Show all ' + $total + ' lines</summary>'); $folded = $true }
    if ($heads -and $heads.ContainsKey([string]$i)) { [void]$sb.Append('<p class="sg-sthead">' + (Hx ([string]$heads[[string]$i])) + '</p>') }
    [void]$sb.Append('<div class="sg-st">')
    $len = @($stz[$i]).Count
    for ($j = 0; $j -lt $len; $j++) {
      [void]$sb.Append('<p class="sg-ln">')
      foreach ($k in $keys) { $line = [string]@(@($parts[$k]['stanzas'])[$i])[$j]; [void]$sb.Append('<span class="' + $cls[$k] + '"' + $attrs[$k] + '>' + $(if ($line) { Hx $line } else { '&#160;' }) + '</span>') }
      [void]$sb.Append('</p>')
    }
    [void]$sb.Append('</div>'); $shown += $len
  }
  if ($folded) { [void]$sb.Append('</details>') }
  return $sb.Append('</div>').ToString()
}
function SongWords($sg) {
  # the original's column is named after the song's first language, unless the translation file says what the printed
  # text is (label, lang: the Llibre Vermell's pieces are "Latin and Catalan", la)
  $tx = $sg['text']; $parts = $tx['parts']; $code = if ($tx['lang']) { [string]$tx['lang'] } else { SongLang $sg }
  $lname = if ($tx['label']) { [string]$tx['label'] } elseif (@($sg['langs']).Count) { ([string]@($sg['langs'])[0]['name']) -replace '\s*\(.*$', '' } else { 'Original' }
  $shape = { param($p) (@($p['stanzas']) | ForEach-Object { @($_).Count }) -join ',' }
  $dir = if ($SONGRTL -contains $code) { ' dir="rtl"' } else { '' }
  $attrs = @{ orig = $(if ($code -and $code -ne 'en') { ' lang="' + $code + '"' + $dir } else { ' data-say' }); rom = $(if ($code) { ' lang="' + $code + '-Latn"' } else { '' }); en = ' data-say' }
  $isEn = ($code -eq 'en' -and -not $parts.ContainsKey('en'))
  $labels = @{ orig = $(if ($isEn) { 'The words' } else { $lname }); rom = 'Romanized'; en = 'In English' }
  $keys = New-Object Collections.Generic.List[string]; $own = New-Object Collections.Generic.List[string]
  # the first part present leads (the original; a song known only in an old translation, the Aten hymn, has none)
  $base = @('orig', 'rom', 'en' | Where-Object { $parts.ContainsKey($_) })[0]
  $o = & $shape $parts[$base]
  foreach ($k in 'orig', 'rom', 'en') { if ($parts.ContainsKey($k)) { if ($k -eq $base -or (& $shape $parts[$k]) -eq $o) { $keys.Add($k) } else { $own.Add($k) } } }
  $total = 0; foreach ($st in @($parts[$base]['stanzas'])) { $total += @($st).Count }
  $sb = New-Object Text.StringBuilder
  if ($keys.Count -gt 1) {
    [void]$sb.Append('<div class="sg-show" role="group" aria-label="Show these columns">' + (($keys | ForEach-Object { '<button type="button" aria-pressed="true" data-col="' + $_ + '">' + (Hx $labels[$_]) + '</button>' }) -join '') + '</div>')
  }
  [void]$sb.Append('<div class="sg-blocks' + $(if ($own.Count) { ' sg-blocks-2' } else { '' }) + '">' + (SongBlock $parts $keys $labels $attrs $total $tx['heads']))
  foreach ($k in $own) { $t2 = 0; foreach ($st in @($parts[$k]['stanzas'])) { $t2 += @($st).Count }; [void]$sb.Append((SongBlock $parts @($k) $labels $attrs $t2)) }
  [void]$sb.Append('</div>')
  # where each part comes from: an imported text names its edition and page; our own translations and romanizations say so
  $cr = New-Object Collections.Generic.List[string]
  foreach ($k in 'orig', 'rom', 'en') {
    if (-not $parts.ContainsKey($k)) { continue }; $p = $parts[$k]
    if ($p['own']) {
      $cr.Add($(if ($k -eq 'en') { 'The English is the Institute&#8217;s own translation, made from the original for this page.' } else { 'The romanization is the Institute&#8217;s own (' + (Hx ([string]$tx['scheme'])) + ').' }))
    } else {
      # a text gathered from several pages (Martí's poems, the Llibre Vermell's songs) names each page
      $also = @($p['also'] | Where-Object { $_ })
      $src = if ($also.Count) { (SongSrcName ([string]$p['source'])) + ' (' + ((@(@{ url = $p['url']; page = $p['page'] }) + $also | Group-Object { [string]$_['url'] } | ForEach-Object { $_.Group[0] } | ForEach-Object { '<a href="' + (Hx ([string]$_['url'])) + '" target="_blank" rel="noopener">' + (Hx ([string]$_['page'])) + '</a>' }) -join ', ') + ')' } else { '<a href="' + (Hx ([string]$p['url'])) + '" target="_blank" rel="noopener">' + (SongSrcName ([string]$p['source'])) + '</a>' }
      $cr.Add($(if ($k -eq 'orig') { $(if ($isEn) { 'Words' } else { 'Original' }) } elseif ($k -eq 'en') { 'English' } else { 'Romanized' }) + ': ' + (Hx ([string]$p['credit'])) + '. Text from ' + $src + '.')
    }
  }
  if ($tx['tentative']) { $cr.Add('The original is hard to read in places, and our translation of those lines is tentative.') }
  # words not in English and no translation beside them (the Huron Carol's Wendat): say so rather than leave it unexplained
  if (-not $isEn -and $code -ne 'en' -and -not $parts.ContainsKey('en')) { $cr.Add('There is no English translation here yet: the Institute translates a song only where every line can be rendered with confidence.') }
  [void]$sb.Append('<div class="sg-credit">' + (($cr | ForEach-Object { '<p>' + $_ + '</p>' }) -join '') + '</div>')
  $nt = @($tx['notes'] | Where-Object { $_ })
  if ($nt.Count) { [void]$sb.Append('<details class="sg-notes"><summary>Notes on the translation (' + $nt.Count + ')</summary><ul>' + (($nt | ForEach-Object { '<li>' + (Hx ([string]$_)) + '</li>' }) -join '') + '</ul></details>') }
  return $sb.ToString()
}
function SongChain($items) {
  '<ul class="sg-chain">' + ((@($items) | ForEach-Object {
    $t = if ($_['slug']) { '<a href="/songs/' + $_['slug'] + '">' + (Hx ([string]$_['title'])) + '</a>' } else { '<span class="sg-chain-n">' + (Hx ([string]$_['title'])) + '</span>' }
    '<li>' + $t + $(if ($_['year']) { ' <span class="sg-chain-y">' + (Hx ([string]$_['year'])) + '</span>' } else { '' }) + $(if ($_['how']) { '<span class="sg-chain-h">' + (Hx ([string]$_['how'])) + '</span>' } else { '' }) + '</li>' }) -join '') + '</ul>'
}
$SONGURL = [Text.RegularExpressions.MatchEvaluator] { param($m) '<a href="' + $m.Value + '" target="_blank" rel="noopener">' + $m.Value + '</a>' }
# a song's own title, "its script / its romanization": each half marked with its language, the first right to left
# where the script is (one span for both ran the Latin half backwards into the Arabic)
function SongLocal([string]$loc, [string]$code) {
  $parts = $loc -split ' / ', 2; $rtl = $SONGRTL -contains $code
  $a = if ($code -and $code -ne 'en') { ' lang="' + $code + '"' + $(if ($rtl) { ' dir="rtl"' } else { '' }) } else { '' }
  if ($parts.Count -eq 2) { return '<bdi' + $a + '>' + (Hx $parts[0]) + '</bdi> / <bdi' + $(if ($code -and $code -ne 'en') { ' lang="' + $code + '-Latn"' } else { '' }) + '>' + (Hx $parts[1]) + '</bdi>' }
  return '<bdi' + $a + '>' + (Hx $loc) + '</bdi>'
}
function SongPerson([string]$s) { $s -and $s -notmatch '^(?i)(traditional|anonymous|not known|unknown)\b' }
$songNoText = 0
for ($songI = 0; $songI -lt $SONGS.Count; $songI++) {
  $sg = $SONGS[$songI]; $slug = [string]$sg['slug']; $path = '/songs/' + $slug
  # as the ladders: the prose is linked only in full builds, so -SkipEntries keeps the pages as they are (4 Nov 2026: it
  # had rewritten all 301 without their gold links)
  if (($SkipEntries -or -not $SONGLINK) -and (Test-Path "$Repo\songs\$slug")) { $WROTE[(Join-Path $Repo ('songs\' + $slug)).ToLowerInvariant()] = 1; $SMNEW[$path] = if ($SM.ContainsKey($path)) { $SM[$path] } else { @('', $TODAY) }; continue }
  $title = [string]$sg['title']; $code = SongLang $sg; $yr = [int]$sg['year']
  $songCtx = @(($yr - 200), ($yr + 200))
  $crumb = Crumbs @(@('Home', '/'), @('Songs in History', '/songs/'), @($title, $null))
  $sb = New-Object Text.StringBuilder(16000)
  [void]$sb.Append('<main id="main" class="sg-page ref-page">' + "`n<div class=`"sg-wrap`">`n" + $crumb[0] + "`n<article class=`"sg-view`">`n")
  $loc = [string]$sg['local']
  [void]$sb.Append('<header class="sg-head"><p class="featured-region">' + (Hx (SongTypes $sg)) + ' · ' + (Hx (SongYear $sg)) + ' · ' + (Hx ([string]$sg['region'])) + '</p><h1 class="sg-title">' + (Hx $title) + '</h1>' +
    $(if ($loc) { '<p class="sg-local">' + (SongLocal $loc $code) + '</p>' } else { '' }) + '<p class="sg-kid" data-say>' + (Hx ([string]$sg['kid'])) + "</p></header>`n")
  # where it comes from
  $langs = (@($sg['langs']) | ForEach-Object { [string]$_['name'] }) -join ', '
  $facts = @(@('Words', [string]$sg['lyricist']), @('Music', [string]$sg['composer']), @('Culture', [string]$sg['culture']), @('Language', $langs), @('Place', [string]$sg['place']), @('Date', [string]$sg['date']))
  $sgSt = [string]$sg['status'] -replace ',\s*licensed CC [^;]*$', ''
  $stat = if ($sg['pd']) { 'Public domain (' + $sgSt + ')' } else { 'In copyright (' + $sgSt + ')' }
  [void]$sb.Append('<dl class="sg-facts">' + ((@($facts | Where-Object { $_[1] -and $_[1] -notmatch '^(?i)not known$' }) | ForEach-Object { '<div><dt>' + $_[0] + '</dt><dd>' + (Hx $_[1]) + '</dd></div>' }) -join '') +
    '<div><dt>Type</dt><dd>' + (Hx (SongTypes $sg)) + '</dd></div><div><dt>The words</dt><dd>' + (Hx $stat) + "</dd></div></dl>`n")
  if (-not $sg['kids']) {
    [void]$sb.Append('<p class="kd-note">This song is about hard things from the past, like war, cruelty or death. You can read about it with a grown-up.</p><button type="button" class="kd-story sg-kd-open">Read about this song</button>' + "`n")
  }
  [void]$sb.Append('<div class="sg-body' + $(if (-not $sg['kids']) { ' sg-fold' } else { '' }) + '">' + "`n")
  [void]$sb.Append('<section class="sg-sec" id="story"><h2>The story</h2>' + ((@($sg['story']) | ForEach-Object { '<p>' + (SongLink ([string]$_) $songCtx) + '</p>' }) -join '') + "</section>`n")
  [void]$sb.Append('<section class="sg-sec" id="meaning"><h2>What it says</h2>' + ((@($sg['meaning']) | ForEach-Object { '<p>' + (SongLink ([string]$_) $songCtx) + '</p>' }) -join '') + "</section>`n")
  [void]$sb.Append('<section class="sg-sec" id="words"><h2>The words</h2>')
  # a note above words printed as the historical record (make-data.js CAUTION: Foster's minstrel-stage words)
  if ($sg['text'] -and $sg['caution']) { [void]$sb.Append('<p class="sg-caution" data-say>' + (Hx ([string]$sg['caution'])) + '</p>') }
  if ($sg['text']) { [void]$sb.Append((SongWords $sg)) }
  # where Genius has the lyrics (genius.tsv), the note says so instead of sending the reader away without them
  elseif (-not $sg['pd'] -and $sg['genius']) { [void]$sb.Append('<p class="sg-nowords sg-nowords-g" data-say>The words of this song are still in copyright, so the Institute does not print them itself: Genius shows them below, under its own licence.</p>') }
  elseif (-not $sg['pd']) { [void]$sb.Append('<p class="sg-nowords" data-say>The words of this song are still in copyright, so they are not printed here. &#8220;What it says&#8221; above gives their theme in our own words' + $(if ($sg['video']) { ', and the performance below lets you hear them' } else { '' }) + '.</p>') }
  elseif ($sg['withheld']) { [void]$sb.Append('<p class="sg-nowords" data-say>' + (Hx ([string]$sg['withheld'])) + '</p>') }
  elseif ($sg['genius']) { $songNoText++; [void]$sb.Append('<p class="sg-nowords sg-nowords-g" data-say>The words of this song are in the public domain, but no free, reliable edition has been found yet to import them from, and the Institute never types a song&#8217;s words from memory: Genius shows them below, under its own licence.</p>') }
  else { $songNoText++; [void]$sb.Append('<p class="sg-nowords" data-say>The words of this song are in the public domain, but no free, reliable edition of them has been found yet to import them from, and the Institute never types a song&#8217;s words from memory. &#8220;What it says&#8221; above tells what they are about.</p>') }
  if ($sg['genius'] -and -not $sg['text'] -and -not $sg['withheld']) {
    $sgG = $sg['genius']
    $sgGE = $sg['geniusEn']
    # Genius's English translation of a song not sung in English (genius-en.tsv), shown the same way, beside the lyrics.
    # Since 10 Dec 2026 (the user: "instead of keeping a collapsible window or something that is different to the other
    # lyrics") the words stand open like the printed ones: column heads as .sg-lyrics has them, Genius's official embed in
    # each column (songs.js loads it as the section nears the screen; without scripts the link to Genius stays), credited.
    $sgUrl = Hx ([string]$sgG['url'])
    [void]$sb.Append('<div class="sg-genius' + $(if ($sgGE) { ' sg-genius-2' } else { '' }) + '"><div class="sg-colhead sg-genius-head"><span class="sg-o">Words</span>' + $(if ($sgGE) { '<span class="sg-e">English</span>' } else { '' }) + '</div>' +
      '<div class="sg-genius-frames"><div class="sg-genius-slot" data-genius="' + [int]$sgG['id'] + '" data-what="Lyrics"><a class="sg-genius-fallback" href="' + $sgUrl + '" target="_blank" rel="noopener">The lyrics on Genius</a></div>' +
      $(if ($sgGE) { '<div class="sg-genius-slot" data-genius="' + [int]$sgGE['id'] + '" data-what="English translation"><a class="sg-genius-fallback" href="' + (Hx ([string]$sgGE['url'])) + '" target="_blank" rel="noopener">The English translation on Genius</a></div>' } else { '' }) +
      '</div><p class="sg-genius-note">Lyrics' + $(if ($sgGE) { ' and English translation' } else { '' }) + ' from <a href="' + $sgUrl + '" target="_blank" rel="noopener">Genius</a>, shown through Genius&#8217;s own embed under its licence.</p></div>')
  }
  [void]$sb.Append("</section>`n</div>`n")
  $v = $sg['video']
  if ($v) {
    $vid = [string]$v['id']
    [void]$sb.Append('<section class="sg-sec" id="listen"><h2>Listen</h2><div class="sg-video" data-yt="' + (Hx $vid) + '" data-title="' + (Hx ($title + ': ' + [string]$v['note'])) + '"><button type="button" class="sg-play"><span class="sg-play-ic" aria-hidden="true"></span><span class="sg-play-t">Play the performance</span><span class="sg-play-n">' + (Hx ([string]$v['note'])) + '</span></button></div>' +
      '<p class="sg-video-cr">On YouTube, from the channel ' + (Hx ([string]$v['channel'])) + '. Pressing play loads YouTube&#8217;s player. <a href="https://www.youtube.com/watch?v=' + (Hx $vid) + '" target="_blank" rel="noopener">Watch on YouTube<span aria-hidden="true"> &#8599;</span></a></p>' + "</section>`n")
  }
  $ins = @($sg['inspired']); $insBy = @($sg['inspiredBy'])
  if ($ins.Count) { [void]$sb.Append('<section class="sg-sec" id="inspired"><h2>What it inspired</h2>' + (SongChain $ins) + "</section>`n") }
  if ($insBy.Count) { [void]$sb.Append('<section class="sg-sec" id="inspired-by"><h2>What it drew on</h2>' + (SongChain $insBy) + "</section>`n") }
  $chips = @(@($sg['people']) + @($sg['places']) + @($sg['events']) | Where-Object { $_ } | Select-Object -Unique)
  if ($chips.Count) { [void]$sb.Append('<section class="sg-sec"><h2>People, places and events</h2><div class="tih-tags">' + (($chips | ForEach-Object { SongChip ([string]$_) }) -join '') + "</div></section>`n") }
  if ($SGSPEECH.ContainsKey([string]$sg['slug'])) { [void]$sb.Append('<section class="sg-sec"><h2>Great speeches</h2><p>Speeches by people this song names:</p><div class="tih-tags">' + (($SGSPEECH[[string]$sg['slug']].ToArray() | Sort-Object { [double]$_['year'] } | ForEach-Object { '<a class="tih-tag" href="/speeches/' + $_['slug'] + '">' + (Hx ([string]$_['title'])) + '</a>' }) -join '') + "</div></section>`n") }
  $srcs = @($sg['sources'])
  # "Meanwhile in the world" in the song's year (not for an undated song)
  if (-not $sg['undated']) { [void]$sb.Append('<section class="meanwhile" data-y="' + [int]$sg['year'] + '" aria-label="Meanwhile in the world"></section>' + "`n") }
  if ($srcs.Count) { [void]$sb.Append('<section class="sg-sec sg-sources"><h2>Sources</h2><ul class="essay-refs">' + (($srcs | ForEach-Object { '<li>' + ([regex]::Replace((Hx ([string]$_)), 'https?://[^\s,;<]+', $SONGURL)) + '</li>' }) -join '') + "</ul></section>`n") }
  [void]$sb.Append((CiteBox $title ($SITE + $path) 'Songs in History') + "`n")
  $pv = $SONGS[($songI - 1 + $SONGS.Count) % $SONGS.Count]; $nx = $SONGS[($songI + 1) % $SONGS.Count]
  [void]$sb.Append('<nav class="ref-prevnext" aria-label="Other songs"><a class="prev" rel="prev" href="/songs/' + $pv['slug'] + '"><span class="lbl">&larr; Earlier song</span><span class="nm">' + (Hx ([string]$pv['title'])) + '</span></a><a class="next" rel="next" href="/songs/' + $nx['slug'] + '"><span class="lbl">Later song &rarr;</span><span class="nm">' + (Hx ([string]$nx['title'])) + "</span></a></nav>`n")
  [void]$sb.Append('<p class="enc-article-foot"><a class="enc-random-link" href="/songs/">All songs in history &rarr;</a></p>' + "`n</article>`n</div>`n</main>`n<script src=`"/songs.js?v=$songJsV`" defer></script>`n")
  $hasWords = [bool]$sg['text']
  # the longest subtitle that keeps the title within 70 characters (FitTitle drops the labels after it first)
  $ptName = $title + $(if ($loc -and $loc -ne $title -and ($title.Length + $loc.Length) -lt 40) { ' (' + $loc + ')' } else { '' })
  $ptSub = @($(if ($hasWords) { ': Story, Meaning and Lyrics'; ': History and Lyrics' } else { ': Story and Meaning'; ': History' }) | Where-Object { ($ptName + $_).Length -le 70 })
  $pt = $ptName + $(if ($ptSub.Count) { $ptSub[0] } else { '' }) + ' — Songs in History — The Epoch Institute'
  # the snippet says what the page offers (Nov 2026; until then the story's first sentence, which began mid-history),
  # each part only where the page has it, then the song in one line (the kid line, else the story's first sentence)
  $sgParts = $(if ($sg['text']) { $sgP = $sg['text']['parts']; $sgL = if ($sg['langs'] -and @($sg['langs']).Count) { [string]@($sg['langs'])[0]['name'] } else { '' }
      if ($sgP['orig'] -and $sgP['en'] -and $sgL -and $sgL -ne 'English') { "the $sgL lyrics with an English translation" } else { 'the lyrics' } } elseif ($sg['genius']) { 'the lyrics from Genius' } else { $null })
  $sgOffer = @('the story', 'what it means') + @($sgParts | Where-Object { $_ }) + @($(if ($sg['video']) { 'a performance' }) | Where-Object { $_ })
  $sgOfferS = ($sgOffer[0..($sgOffer.Count - 2)] -join ', ') + ' and ' + $sgOffer[-1]
  $sgLine = if ($sg['kid']) { [string]$sg['kid'] } else { [string]@($sg['story'])[0] }
  $desc = [EpochBuild.W]::Summary($title + ': ' + $sgOfferS + '. ' + $sgLine, 155)
  $ld = $crumb[1] + ',{"@type":"MusicComposition","name":' + (Js $title) + $(if ($loc) { ',"alternateName":' + (Js $loc) } else { '' }) + ',"url":' + (Js ($SITE + $path)) + ',"description":' + (Js $desc) +
    ',"genre":[' + ((@($sg['types']) | ForEach-Object { Js $SONGTYPE[[string]$_] }) -join ',') + ']' + $(if (@($sg['langs']).Count) { ',"inLanguage":[' + ((@($sg['langs']) | ForEach-Object { Js ([string]$_['code']) }) -join ',') + ']' } else { '' }) +
    $(if (SongPerson ([string]$sg['lyricist'])) { ',"lyricist":{"@type":"Person","name":' + (Js ([string]$sg['lyricist'])) + '}' } else { '' }) + $(if (SongPerson ([string]$sg['composer'])) { ',"composer":{"@type":"Person","name":' + (Js ([string]$sg['composer'])) + '}' } else { '' }) +
    ',"isPartOf":{"@type":"CollectionPage","name":"Songs in History","url":"' + $SITE + '/songs/"},"publisher":' + $ORG + '}'
  $ogS = Poster ('song-' + $slug)
  Emit $path (Page @{ title = $pt; desc = $desc; path = $path; type = 'article'; img = $(if ($ogS) { $ogS } else { Poster 'page-songs' }); imgW = 1200; imgH = 630; ld = $ld; nav = 'songs'; body = $sb.ToString() })
}
# the index: every song by era, with filters (songs.js) and the songs that led to other songs
$crumb = Crumbs @(@('Home', '/'), @('Songs in History', $null))
$ib = New-Object Text.StringBuilder(120000)
$songW = @($SONGS | Where-Object { $_['text'] }).Count; $songV = @($SONGS | Where-Object { $_['video'] }).Count
$songLangs = @($SONGS | ForEach-Object { @($_['langs']) | ForEach-Object { [string]$_['code'] } } | Sort-Object -Unique).Count
$songG = @($SONGS | Where-Object { -not $_['text'] -and $_['genius'] -and -not $_['withheld'] }).Count
$songGE = @($SONGS | Where-Object { -not $_['text'] -and $_['genius'] -and $_['geniusEn'] -and -not $_['withheld'] }).Count
$songNoneC = @($SONGS | Where-Object { -not $_['text'] -and -not $_['genius'] -and -not $_['pd'] }).Count
$songNoneP = @($SONGS | Where-Object { -not $_['text'] -and -not $_['genius'] -and $_['pd'] -and -not $_['withheld'] }).Count
$songHeldN = @($SONGS | Where-Object { -not $_['text'] -and $_['withheld'] }).Count
$songNone = $songNoneC + $songNoneP + $songHeldN
$songNoneParts = New-Object Collections.Generic.List[string]
if ($songNoneC) { $songNoneParts.Add([string]$songNoneC + ' still in copyright') }
if ($songNoneP) { $songNoneParts.Add([string]$songNoneP + ' in the public domain with no free edition found') }
if ($songHeldN) { $songNoneParts.Add([string]$songHeldN + ' withheld, the page saying why') }
# the words counted for the index intro: printed here (imported from free editions), shown by Genius's embed, or not yet
$songNoneTxt = $(if ($songNone) { 'The other ' + $songNone + ' have no words here yet (' + ($songNoneParts -join ', ') + '). ' } else { '' })
[void]$ib.Append('<main id="main" class="sg-page sg-index ref-page">' + "`n<div class=`"sg-wrap`">`n" + $crumb[0] + "`n")
[void]$ib.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Songs in History</h1><p class="ref-lede">' + $SONGS.Count + ' songs that people have sung and handed down, in ' + $songLangs + ' languages, from a Sumerian hymn to the goddess of beer, copied about 1800 BCE, to songs of the last years of apartheid and of the Cold War. Each gives who made it, where and in what language, its story, what it says and the songs it led to.</p>' +
  '<p class="ref-lede sg-lede-words">The words of <b>' + $songW + '</b> are printed here, imported from free editions and never typed: in the original and, for the songs not in English, romanized and translated line by line. For <b>' + $songG + '</b> more, still in copyright or with no free edition yet, the lyrics on the song&#8217;s page come from Genius' + $(if ($songGE) { ' (and, for ' + $songGE + ' not sung in English, its English translation)' } else { '' }) + ', under its own licence. ' +
  $songNoneTxt +
  '<b>' + $songV + '</b> have a performance to listen to.</p></header>' + "`n")
# filters: words in the name, type, era, region, with words, with a performance (songs.js; without it every song shows)
[void]$ib.Append('<form class="sg-filters" role="search" aria-label="Find a song" onsubmit="return false"><label class="sg-f-q"><span class="sr-only">Find a song</span><input type="search" id="sg-q" placeholder="Find a song, a language, a place…" autocomplete="off"></label>' +
  '<div class="sg-f-types" role="group" aria-label="Type of song"><button type="button" class="sg-f-type" data-t="" aria-pressed="true">All <span>' + $SONGS.Count + '</span></button>' +
  ((@($SONGTYPE.Keys | ForEach-Object { $tk = $_; $tn = @($SONGS | Where-Object { @($_['types']) -contains $tk }).Count; if ($tn) { '<button type="button" class="sg-f-type" data-t="' + $tk + '" aria-pressed="false">' + $SONGTYPE[$tk] + ' <span>' + $tn + '</span></button>' } })) -join '') + '</div>' +
  '<div class="sg-f-row"><label><span>Era</span><select id="sg-era"><option value="">All eras</option>' + ((@($SONGERA.Keys | ForEach-Object { '<option value="' + $_ + '">' + $SONGERA[$_] + '</option>' })) -join '') + '</select></label>' +
  '<label><span>Region</span><select id="sg-region"><option value="">All regions</option>' + ((@($SONGS | ForEach-Object { [string]$_['region'] } | Sort-Object -Unique) | ForEach-Object { '<option>' + (Hx $_) + '</option>' }) -join '') + '</select></label>' +
  '<label class="sg-f-chk"><input type="checkbox" id="sg-w"> With the words</label><label class="sg-f-chk"><input type="checkbox" id="sg-v"> With a performance</label></div>' +
  '<p class="sg-f-count" id="sg-count" aria-live="polite"></p></form>' + "`n")
foreach ($era in $SONGERA.Keys) {
  $grp = @($SONGS | Where-Object { [string]$_['era'] -eq $era }); if (-not $grp.Count) { continue }
  [void]$ib.Append('<section class="sg-era" data-era="' + $era + '"><h2 class="ref-sec-title">' + $SONGERA[$era] + '</h2><div class="sg-grid">')
  foreach ($sg in $grp) {
    $code = SongLang $sg; $loc = [string]$sg['local']
    $q = ([string]$sg['title'] + ' ' + $loc + ' ' + [string]$sg['culture'] + ' ' + ((@($sg['langs']) | ForEach-Object { [string]$_['name'] }) -join ' ') + ' ' + [string]$sg['place'] + ' ' + [string]$sg['lyricist'] + ' ' + [string]$sg['composer'])
    [void]$ib.Append('<a class="sg-card" href="/songs/' + $sg['slug'] + '" data-t="' + ((@($sg['types'])) -join ' ') + '" data-e="' + $era + '" data-r="' + (Hx ([string]$sg['region'])) + '" data-w="' + $(if ($sg['text']) { 1 } else { 0 }) + '" data-v="' + $(if ($sg['video']) { 1 } else { 0 }) + '" data-k="' + $(if ($sg['kids']) { 1 } else { 0 }) + '" data-q="' + (Hx $q) + '">' +
      '<span class="sg-card-k">' + (Hx (SongTypes $sg)) + ' · ' + (Hx (SongYear $sg)) + '</span><span class="sg-card-t">' + (Hx ([string]$sg['title'])) + '</span>' +
      $(if ($loc) { '<span class="sg-card-l">' + (SongLocal $loc $code) + '</span>' } else { '' }) +
      '<span class="sg-card-m">' + (Hx ((@([string]$sg['culture'], ((@($sg['langs']) | ForEach-Object { ([string]$_['name']) -replace '\s*\(.*$', '' }) -join ', ')) | Where-Object { $_ }) -join ' · ')) + '</span>' +
      '<span class="sg-card-f">' + $(if ($sg['text']) { '<span class="sg-badge sg-badge-w">Words</span>' } elseif (-not $sg['pd']) { '<span class="sg-badge sg-badge-c">In copyright</span>' } else { '' }) + $(if ($sg['video']) { '<span class="sg-badge sg-badge-v">Listen</span>' } else { '' }) + '</span></a>')
  }
  [void]$ib.Append("</div></section>`n")
}
[void]$ib.Append('<p class="sg-none" id="sg-none" hidden>No song matches these choices. <button type="button" id="sg-reset">Show every song</button></p>' + "`n")
# songs that led to other songs in the library
$songFam = New-Object Collections.Generic.List[string]
foreach ($sg in $SONGS) { foreach ($x in @($sg['inspired'])) { if ($x['slug'] -and -not $x['back']) { $to = @($SONGS | Where-Object { $_['slug'] -eq $x['slug'] })[0]
  $songFam.Add('<li><a href="/songs/' + $sg['slug'] + '">' + (Hx ([string]$sg['title'])) + '</a> <span class="sg-fam-arrow" aria-label="led to">&rarr;</span> <a href="/songs/' + $to['slug'] + '">' + (Hx ([string]$to['title'])) + '</a>' + $(if ($x['how']) { '<span class="sg-chain-h">' + (Hx ([string]$x['how'])) + '</span>' } else { '' }) + '</li>') } } }
foreach ($sg in $SONGS) { foreach ($x in @($sg['inspiredBy'])) { if ($x['slug'] -and -not $x['back']) { $fr = @($SONGS | Where-Object { $_['slug'] -eq $x['slug'] })[0]
  $songFam.Add('<li><a href="/songs/' + $fr['slug'] + '">' + (Hx ([string]$fr['title'])) + '</a> <span class="sg-fam-arrow" aria-label="led to">&rarr;</span> <a href="/songs/' + $sg['slug'] + '">' + (Hx ([string]$sg['title'])) + '</a>' + $(if ($x['how']) { '<span class="sg-chain-h">' + (Hx ([string]$x['how'])) + '</span>' } else { '' }) + '</li>') } } }
if ($songFam.Count) { [void]$ib.Append('<section class="sg-sec sg-fam"><h2 class="ref-sec-title">Songs that led to songs</h2><p>Tunes travel: an anthem borrows a hymn&#8217;s melody, a farewell song becomes a graduation song on the other side of the world. These are the links between the songs in this library; every song&#8217;s page lists many more.</p><ul class="sg-chain">' + ($songFam -join '') + "</ul></section>`n") }
[void]$ib.Append('<section class="sg-sec sg-howto"><h2 class="ref-sec-title">How the songs are told</h2><p>The words of a song appear only where they are in the public domain: traditional and anonymous songs, and words whose authors died long ago or that were published before 1930. They are imported from the editions that hold them (Wikisource, Project Gutenberg, or the public-domain words quoted in Wikipedia&#8217;s articles), never typed from memory, and each names its edition. Where no older translation is free to use, the English and the romanization are the Institute&#8217;s own, made line by line from the original; notes say where a line can be read more than one way. Songs whose words are still in copyright have their story and their theme, told in our own words, but not their words.</p><p>Each performance was chosen by ear and by its source: the performers&#8217; own channels, choirs, ensembles and institutions, and old recordings. YouTube&#8217;s player loads only when you press play.</p></section>' + "`n")
# search inside the words (Nov 2026): data/song-lines.json [[slug, title, [lines of the original, romanized and English]]],
# fetched by songs.js only when the field is first used
$slRows = New-Object Collections.Generic.List[string]
foreach ($sg in $SONGS) {
  if (-not $sg['text']) { continue }; $slP = $sg['text']['parts']; $slL = New-Object Collections.Generic.List[string]
  foreach ($slk in 'orig', 'rom', 'en') { if ($slP.ContainsKey($slk)) { foreach ($st in @($slP[$slk]['stanzas'])) { foreach ($ln in @($st)) { if ([string]$ln) { $slL.Add((Js ([string]$ln))) } } } } }
  if ($slL.Count) { $slRows.Add('[' + (Js ([string]$sg['slug'])) + ',' + (Js ([string]$sg['title'])) + ',[' + ($slL -join ',') + ']]') }
}
$slJson = '[' + ($slRows -join ",`n") + "]`n"
# songq-data.js: "Where is this song from?" (/games#songq): the songs with their words, each with up to four lines of
# EVERY stanza (B3, 4 Nov 2026: a song dealt again shows its next stanza, not the same lines; a stanza of fewer than two
# lines or one already given, a chorus sung again, is left out) in the original and, where the English has the same
# stanzas (or for the first), in English; its region, culture, place and date; in a fixed order (by a hash of the slug,
# so a song added later takes its own place) that games.js deals five a day from.
$sqRows = New-Object Collections.Generic.List[object]
foreach ($sg in $SONGS) {
  if (-not $sg['text']) { continue }; $sqP = $sg['text']['parts']; if (-not $sqP.ContainsKey('orig')) { continue }
  $sqOS = @($sqP['orig']['stanzas']); $sqES = if ($sqP.ContainsKey('en') -and $sqP['en']['stanzas']) { @($sqP['en']['stanzas']) } else { @() }
  $sqStO = New-Object Collections.Generic.List[string]; $sqStE = New-Object Collections.Generic.List[string]; $sqSeen = @{}
  for ($sqI = 0; $sqI -lt $sqOS.Count; $sqI++) {
    $sqO = @(@($sqOS[$sqI]) | Where-Object { [string]$_ } | Select-Object -First 4)
    if ($sqO.Count -lt 2) { continue }
    $sqK = $sqO -join "`n"; if ($sqSeen.ContainsKey($sqK)) { continue }; $sqSeen[$sqK] = 1
    $sqE = if ($sqI -lt $sqES.Count -and ($sqI -eq 0 -or $sqES.Count -eq $sqOS.Count)) { @(@($sqES[$sqI]) | Where-Object { [string]$_ } | Select-Object -First 4) } else { @() }
    $sqStO.Add('[' + (($sqO | ForEach-Object { Js ([string]$_) }) -join ',') + ']'); $sqStE.Add('[' + (($sqE | ForEach-Object { Js ([string]$_) }) -join ',') + ']')
  }
  if (-not $sqStO.Count) { continue }
  $sqRows.Add([pscustomobject]@{ h = [EpochBuild.W]::Sha1([string]$sg['slug']); j = '[' + (Js ([string]$sg['slug'])) + ',' + (Js ([string]$sg['title'])) + ',' + (Js ([string]$sg['region'])) + ',' + (Js ([string]$sg['culture'])) + ',' + (Js ([string]$sg['place'])) + ',' + (Js (SongYear $sg)) + ',[' + ($sqStO -join ',') + '],[' + ($sqStE -join ',') + '],' + $(if ($sg['kids']) { 1 } else { 0 }) + ']' })
}
$sqJs = "// Generated by scripts/build-pages.ps1 for /games#songq. Do not edit.`n// [slug, title, region, culture, place, date, [stanzas: [original lines]], [the same stanzas in English, [] where none], fit for Kids mode]`nvar SONGQ = [`n" + ((@($sqRows | Sort-Object h) | ForEach-Object { $_.j }) -join ",`n") + "`n];`n"
if ([EpochBuild.W]::WriteIfChanged("$Repo\songq-data.js", $sqJs)) { $NWRITE++ }
$sqV = [EpochBuild.W]::Sha1($sqJs).Substring(0, 10)
$t = [IO.File]::ReadAllText("$Repo\games", $U8); $t2 = [regex]::Replace($t, "SONGQ_SRC = '[^']*'", "SONGQ_SRC = '/songq-data.js?v=$sqV'"); if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\games", $t2)) { $NWRITE++ }
if ([EpochBuild.W]::WriteIfChanged("$Repo\data\song-lines.json", $slJson)) { $NWRITE++ }
# Finish the Line (Nov 2026): five songs a day, the next line of a song to choose; dealt by scripts/tools/make-finish-line.js from
# scripts/songs/songs.json (scripts/finish-line.tsv, append only), which writes line-data.js and stamps its ?v= into /games (LINE_SRC)
foreach ($flL in (& $songExe "$PSScriptRoot\tools\make-finish-line.js")) { Say $flL }
if ($LASTEXITCODE) { throw 'Finish the Line: scripts/tools/make-finish-line.js failed (above)' }
$slV = [EpochBuild.W]::Sha1($slJson).Substring(0, 8)
[void]$ib.Append('<section class="sg-sec sg-lines" aria-labelledby="sg-lines-t"><h2 class="ref-sec-title" id="sg-lines-t">Find a line</h2><p>Remember a line but not the song? Search the words of the ' + $slRows.Count + ' songs that carry them, in the original, romanized or in English.</p>' +
  '<label class="sg-f-q"><span class="sr-only">A line or a few words</span><input type="search" id="sg-line" data-src="/data/song-lines.json?v=' + $slV + '" placeholder="A line or a few words…" autocomplete="off"></label><ol class="sg-line-res" id="sg-line-res" aria-live="polite"></ol></section>' + "`n")
[void]$ib.Append("</div>`n</main>`n<script src=`"/songs.js?v=$songJsV`" defer></script>`n")
$title = 'Songs in History: Hymns, Anthems, Laments and Folk Songs — The Epoch Institute'
$desc = "$($SONGS.Count) songs handed down through history, from ancient hymns to protest songs: who made them, what they say, their words and their meaning, and a performance."
Emit '/songs/' (Page @{ title = $title; desc = $desc; path = '/songs/'; type = 'website'; img = (Poster 'page-songs'); imgW = 1200; imgH = 630; ld = ($crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js "$SITE/songs/") + '}'); nav = 'songs'; body = $ib.ToString() })
Say ("songs in history: {0} songs ({1} with their words, {2} with a performance, {3} public-domain songs still without a text)" -f $SONGS.Count, $songW, $songV, $songNoText)

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Research Series: /essays/<slug> from scripts/essays/NN-slug.html, the cards of /research-series (build:essays) and
# feed.xml. Each source starts with a comment of "key: value" lines (title, subtitle, card: the text of its card,
# desc, published: yyyy-mm-dd, picture: "entry slug|caption" or cover: "path|alt", profiles: slugs), then the essay:
# h2 sections with ids (the last one, id ...-reading, is Further Reading), p, a, i, tables.
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
$ESSAYS = New-Object Collections.Generic.List[object]
foreach ($f in @(Get-ChildItem "$PSScriptRoot\essays\*.html" | Sort-Object Name)) {
  $raw = [IO.File]::ReadAllText($f.FullName, $U8).Replace("`r`n", "`n")
  $esHead = [regex]::Match($raw, '^<!--\n(.*?)\n-->\n', [Text.RegularExpressions.RegexOptions]::Singleline)
  $esName = [regex]::Match($f.BaseName, '^(\d\d)-([a-z0-9-]+)$')
  if (-not $esHead.Success -or -not $esName.Success) { throw "essay $($f.Name): needs a name NN-slug.html and a header comment" }
  $hd = @{}; foreach ($l in $esHead.Groups[1].Value -split "`n") { $kv = $l -split ':\s*', 2; if ($kv.Count -eq 2) { $hd[$kv[0].Trim()] = $kv[1].Trim() } }
  foreach ($k in 'title', 'subtitle', 'card', 'desc', 'published') { if (-not $hd[$k]) { throw "essay $($f.Name): no $k" } }
  if ($hd['desc'].Length -gt 160) { throw "essay $($f.Name): desc longer than 160 characters" }
  $ESSAYS.Add([pscustomobject]@{ num = $esName.Groups[1].Value; slug = $esName.Groups[2].Value; hd = $hd; html = $raw.Substring($esHead.Length).Trim()
      date = [datetime]::ParseExact($hd['published'], 'yyyy-MM-dd', $INV) })
}
$esMiss = New-Object Collections.Generic.List[string]; $ESSLK = [ordered]@{}
for ($ei = 0; $ei -lt $ESSAYS.Count; $ei++) {
  $ey = $ESSAYS[$ei]; $hd = $ey.hd; $path = '/essays/' + $ey.slug; $url = $SITE + $path; $title = $hd['title']
  # every link inside the essay must lead somewhere (check-site checks again on the written pages)
  foreach ($m in [regex]::Matches($ey.html, 'href="(/[^"#]*)"')) {
    $h = $m.Groups[1].Value
    if (($h -match '^/encyclopedia/(.+)$' -and -not $BY.ContainsKey($Matches[1])) -or ($h -like '/empire/*' -and -not $EMPURL.ContainsKey($h)) -or ($h -match '^/state/(.+)$' -and -not $NODE.ContainsKey($Matches[1]))) { $esMiss.Add("$($ey.slug): $h") }
  }
  # the sections: the contents list, and the essay apart from its Further Reading
  $secs = [regex]::Matches($ey.html, '<h2 id="([^"]+)">(.*?)</h2>')
  $rm = [regex]::Match($ey.html, '<h2 id="[^"]*-reading">'); $main = if ($rm.Success) { $ey.html.Substring(0, $rm.Index).Trim() } else { $ey.html }
  $refs = if ($rm.Success) { $ey.html.Substring($rm.Index).Trim() } else { '' }
  $words = @(([regex]::Replace($main, '<[^>]+>', ' ') -split '\s+') | Where-Object { $_ }).Count; $ey | Add-Member words $words
  $mins = [Math]::Max(1, [int][Math]::Round($words / 230.0)); $ey | Add-Member mins $mins
  # the picture: an encyclopedia entry's (with its caption and credit) or a cover
  $fig = ''; $ogImg = Poster ('essay-' + $ey.slug); $ogW = 1200; $ogH = 630; $imgLd = $null; $cardImg = ''
  if ($hd['picture']) {
    $pp = $hd['picture'] -split '\|', 2; $o = $BY[$pp[0]]; if (-not $o -or -not $o.img) { throw "essay $($ey.slug): no picture for $($pp[0])" }
    # the games' 800 px copy of the same Commons file when there is one, else the entry's thumbnail
    $pic = if (Test-Path "$Repo\images\games\$($pp[0]).jpg") { "/images/games/$($pp[0]).jpg" } else { $o.img }
    $sz = ImgSize $pic; $artist = if ($o.cr) { [string]$o.cr['artist'] } else { '' }; $lic = if ($o.cr) { [string]$o.cr['licence'] } else { '' }; $src = if ($o.cr) { [string]$o.cr['source'] } else { '' }
    $fig = '<figure class="essay-fig"><img src="' + $pic + '" alt="' + (Hx $o.name) + '"' + $(if ($sz) { ' width="' + $sz[0] + '" height="' + $sz[1] + '"' } else { ' width="320"' }) + ' fetchpriority="high"><figcaption>' + (Hx $pp[1]) +
      '</figcaption></figure>'
    $imgLd = ImageLd $pic $(if ($sz) { $sz[0] }) $(if ($sz) { $sz[1] }) $artist $lic $src; $cardImg = $pic
    if (-not $ogImg) { $ogImg = $pic; $ogW = $(if ($sz) { $sz[0] }); $ogH = $(if ($sz) { $sz[1] }) }
  } elseif ($hd['cover']) {
    $pp = $hd['cover'] -split '\|', 2; $sz = ImgSize $pp[0]
    $fig = '<figure class="essay-fig essay-cover"><img src="' + $pp[0] + '" alt="' + (Hx $pp[1]) + '"' + $(if ($sz) { ' width="' + $sz[0] + '" height="' + $sz[1] + '"' }) + ' fetchpriority="high"></figure>'
    $cardImg = $pp[0]; if (-not $ogImg) { $ogImg = $pp[0]; $ogW = $(if ($sz) { $sz[0] }); $ogH = $(if ($sz) { $sz[1] }) }
  }
  $ey | Add-Member pic $cardImg
  $crumb = Crumbs @(@('Home', '/'), @('Research Series', '/research-series'), @($title, $null))
  $dateTxt = $ey.date.ToString('d MMMM yyyy', $INV)
  $sb = New-Object Text.StringBuilder(40000)
  [void]$sb.Append('<main id="main" class="essay-page ref-page">' + "`n<div class=`"essay-wrap`">`n" + $crumb[0] + "`n<article class=`"essay-view`">`n")
  [void]$sb.Append('<header class="essay-head"><p class="essay-kicker"><a href="/research-series">Research Series</a> · Essay ' + $ey.num + ' · <time datetime="' + $hd['published'] + '">' + $dateTxt + '</time> · ' + $mins + ' min read</p>' +
    '<h1 class="essay-title">' + (Hx $title) + '</h1><p class="essay-sub">' + (Hx $hd['subtitle']) + '</p>' +
    '<p class="page-share-row"><button type="button" class="sp-share page-share" data-share-text="' + (Hx ($title + $(if ($title -match '[?!]$') { ' ' } else { ': ' }) + $hd['subtitle'])) + '" data-share-title="' + (Hx $title) + '" data-share-heading="Share this essay" data-share-url="' + $url + '"' + $(if ($ogImg -like '/images/og/*') { ' data-share-img="' + $ogImg + '"' } else { '' }) + '>Share</button></p></header>' + "`n")
  if ($fig) { [void]$sb.Append($fig + "`n") }
  [void]$sb.Append('<nav class="essay-toc" aria-label="Contents"><p class="essay-toc-k">Contents</p><ol>' + (($secs | ForEach-Object { '<li><a href="#' + $_.Groups[1].Value + '">' + $_.Groups[2].Value + '</a></li>' }) -join '') + "</ol></nav>`n")
  # a table wider than the screen scrolls sideways: it takes the keyboard focus and is named by its caption (WCAG 2.1.1)
  $main = [regex]::Replace($main, '<div class="essay-table-wrap">(\s*<table class="essay-table">\s*<caption>([^<]*)</caption>)', { param($m) '<div class="essay-table-wrap" tabindex="0" role="region" aria-label="' + $m.Groups[2].Value.Replace('"', '&quot;') + '">' + $m.Groups[1].Value })
  [void]$sb.Append('<div class="essay-body">' + "`n" + $main + "`n</div>`n")
  if ($refs) { [void]$sb.Append('<section class="essay-reading">' + "`n" + $refs + "`n</section>`n") }
  $profs = @(($hd['profiles'] -split ',') | ForEach-Object { $_.Trim() } | Where-Object { $_ })
  if ($profs.Count) {
    [void]$sb.Append('<section class="essay-profs"><h2 class="ref-sec-title">Profiles in this essay</h2><ul class="pcards">')
    foreach ($ps in $profs) {
      $pu = @('/empire/', '/religion/', '/language/', '/culture/', '/movement/', '/government/', '/ideology/', '/work/', '/life/', '/city/', '/battle/', '/fiction/', '/myths/') | ForEach-Object { $_ + $ps } | Where-Object { $EMPURL.ContainsKey($_) } | Select-Object -First 1; $em = if ($pu) { $EMPURL[$pu] } else { $null }; if (-not $em) { $esMiss.Add("$($ey.slug): profile $ps"); continue }
      $pts0 = $em['points']; [void]$sb.Append((ProfCard $pu ([string]$em['name']) $(if ($em['span']) { [string]$em['span'] } elseif ($pts0) { (Yr $pts0[0][0]) + ' – ' + (Yr $pts0[-1][0]) } else { (Yr $em['start']) + ' – ' + $(if ($null -eq $em['end']) { 'present' } else { Yr $em['end'] }) }) ''))
    }
    [void]$sb.Append("</ul></section>`n")
  }
  # the profiles this essay names (its list and its links), for their "In the Research Series" line (scripts/essay-links.js)
  $esPr = New-Object Collections.Generic.List[string]
  foreach ($ps in $profs) { foreach ($pre in '/empire/', '/religion/', '/language/', '/culture/', '/movement/', '/government/', '/ideology/', '/work/', '/life/', '/city/', '/battle/', '/fiction/', '/myths/') { if ($EMPURL.ContainsKey($pre + $ps)) { $esPr.Add([string]$EMPURL[$pre + $ps]['name']); break } } }
  foreach ($m in [regex]::Matches($ey.html, 'href="(/(?:empire|religion|language|culture|movement|government|ideology|work|life|city|battle|fiction|myths)/[^"#]+)"')) { if ($EMPURL.ContainsKey($m.Groups[1].Value)) { $esPr.Add([string]$EMPURL[$m.Groups[1].Value]['name']) } }
  $esSeen = @{}; foreach ($pn in $esPr) { if ($esSeen.ContainsKey($pn)) { continue }; $esSeen[$pn] = 1; if (-not $ESSLK.Contains($pn)) { $ESSLK[$pn] = New-Object Collections.Generic.List[string] }; $ESSLK[$pn].Add('[' + (Js $path) + ',' + (Js $title) + ']') }
  [void]$sb.Append($SUPFOOT.Replace('@@SRC@@', 'essay') + "`n")
  [void]$sb.Append((CiteBox $title $url 'Research Series') + "`n")
  $pv = if ($ei -gt 0) { $ESSAYS[$ei - 1] } else { $null }; $nx = if ($ei -lt $ESSAYS.Count - 1) { $ESSAYS[$ei + 1] } else { $null }
  [void]$sb.Append('<nav class="ref-prevnext" aria-label="Other essays">' + $(if ($pv) { '<a class="prev" rel="prev" href="/essays/' + $pv.slug + '"><span class="lbl">&larr; Essay ' + $pv.num + '</span><span class="nm">' + (Hx $pv.hd['title']) + '</span></a>' } else { '' }) +
    $(if ($nx) { '<a class="next" rel="next" href="/essays/' + $nx.slug + '"><span class="lbl">Essay ' + $nx.num + ' &rarr;</span><span class="nm">' + (Hx $nx.hd['title']) + '</span></a>' } else { '' }) + "</nav>`n")
  [void]$sb.Append('<p class="enc-article-foot"><a class="enc-random-link" href="/research-series">All essays in the Research Series &rarr;</a></p>' + "`n</article>`n</div>`n</main>`n")
  $cites = @([regex]::Matches($refs, '<li>(.*?)</li>') | ForEach-Object { Js ([System.Net.WebUtility]::HtmlDecode(([regex]::Replace($_.Groups[1].Value, '<[^>]+>', '')))) })
  $ld = $crumb[1] + ',{"@type":"Article","headline":' + (Js $title) + ',"alternativeHeadline":' + (Js $hd['subtitle']) + ',"description":' + (Js $hd['desc']) + ',"url":' + (Js $url) + ',"mainEntityOfPage":' + (Js $url) +
    ',"inLanguage":"en-GB","datePublished":"' + $hd['published'] + '","dateModified":"@@MOD@@","wordCount":' + $words + ',"author":' + $ORG + ',"publisher":' + $ORG +
    ',"isPartOf":{"@type":"CreativeWorkSeries","name":"Research Series","url":"' + $SITE + '/research-series"},"position":' + [int]$ey.num +
    $(if ($imgLd) { ',"image":' + $imgLd } elseif ($ogImg) { ',"image":' + (Js ($SITE + $ogImg)) } else { '' }) + $(if ($cites.Count) { ',"citation":[' + ($cites -join ',') + ']' } else { '' }) + '}'
  $esJoin = if ($title -match '[?!]$') { ' ' } else { ': ' }   # "Who Should Rule? One, Few or Many", not "Rule?: One"
  Emit $path (Page @{ title = $title + $esJoin + $hd['subtitle'] + ' — The Epoch Institute'; desc = $hd['desc']; path = $path; type = 'article'; img = $ogImg; imgW = $ogW; imgH = $ogH; ld = $ld; nav = 'series'; body = $sb.ToString() })
}
if ($esMiss.Count) { throw ("essays: unknown links " + (($esMiss | Sort-Object -Unique) -join ', ')) }
# the profiles' links to the essays that name them (generator.html reads it: "In the Research Series", after the legacy)
$esText = "// scripts/essay-links.js - written by scripts/build-pages.ps1. Do not edit. Read by generator.html: the Research Series essays that list or link each profile.`nvar ESSAY_LINKS = {`n" + ((@($ESSLK.Keys | ForEach-Object { (Js $_) + ':[' + ($ESSLK[$_] -join ',') + ']' })) -join ",`n") + "`n};`n"
if ([EpochBuild.W]::WriteIfChanged("$Repo\scripts\essay-links.js", $esText)) { $NWRITE++ }
# the cards of /research-series, and its old addresses (the essays opened inside that page: #series-01 ...) forwarded
SetBlock "$Repo\research-series" 'essays' ('<script>(function(){var s={' + (($ESSAYS | ForEach-Object { '"' + $_.num + '":"' + $_.slug + '"' }) -join ',') + '},m=/^#series-(\d\d)$/.exec(location.hash);if(m&&s[m[1]])location.replace("/essays/"+s[m[1]]);})();</script>' + "`n" +
  '<ul class="rs-grid">' + (($ESSAYS | ForEach-Object {
  '<li><a class="rs-card" href="/essays/' + $_.slug + '">' + $(if ($_.pic) { '<span class="rs-pic"><img src="' + $_.pic + '" alt="" loading="lazy"></span>' } else { '' }) +
  '<span class="rs-b"><span class="rs-num">Series ' + $_.num + '</span><span class="rs-title">' + (Hx $_.hd['title']) + '</span><span class="rs-sub">' + (Hx $_.hd['subtitle']) + '</span><span class="rs-desc">' + (Hx $_.hd['card']) + '</span>' +
  '<span class="rs-foot"><span class="rs-cta">Read the essay &rarr;</span><span class="rs-time">' + $_.mins + ' min read</span></span></span></a></li>' }) -join '') + '</ul>')
# feed.xml: the essays, newest first (the guid of each stays the old #series-NN address, so readers see none twice)
$fx = New-Object Text.StringBuilder
[void]$fx.Append('<?xml version="1.0" encoding="UTF-8"?>' + "`n" + '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">' + "`n  <channel>`n    <title>The Epoch Institute — Research Series</title>`n    <link>$SITE/research-series</link>`n    <description>Thematic essays on civilisational rise and collapse.</description>`n    <language>en-gb</language>`n    <atom:link href=`"$SITE/feed.xml`" rel=`"self`" type=`"application/rss+xml`"/>`n")
foreach ($ey in @($ESSAYS | Sort-Object @{ e = { $_.date }; Descending = $true }, @{ e = { $_.num }; Descending = $true })) {
  [void]$fx.Append("    <item>`n      <title>" + (Hx "Series $($ey.num) — $($ey.hd['title'])") + "</title>`n      <link>$SITE/essays/$($ey.slug)</link>`n      <description>" + (Hx "$($ey.hd['subtitle']). $($ey.hd['card'])") + "</description>`n" +
    "      <pubDate>" + $ey.date.ToString('ddd, dd MMM yyyy', $INV) + " 09:00:00 +0000</pubDate>`n      <guid isPermaLink=`"false`">$SITE/research-series#series-$($ey.num)</guid>`n    </item>`n")
}
[void]$fx.Append("  </channel>`n</rss>`n")
if ([EpochBuild.W]::WriteIfChanged("$Repo\feed.xml", $fx.ToString())) { $NWRITE++ }
Say "research essays: $($ESSAYS.Count) ($((($ESSAYS | ForEach-Object { $_.words }) | Measure-Object -Sum).Sum) words)"

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Community articles: /articles/<slug> from data/community/articles.json and the build:articles block of /community,
# which links its cards to these pages. An article the Institute accepts (sent through the /community form or by
# email) is added to the file by hand: {title: a key, author, ts: the date in milliseconds, content: [paragraphs]}
# (until Oct 2026 it was a snapshot of the articles approved in a Google Apps Script). The texts are the authors' own;
# only their layout is made here: leading short lines in capitals are the title (with the next as its second half and
# a third as the subtitle), "PART n …" lines are sections, other short unpunctuated lines subheadings (leading emoji
# dropped), "Source: …" lines source notes, "— End of Document —" is dropped. scripts/community-overrides.tsv: the key
# (title), slug, title, subtitle, author (an empty field keeps what the text gives; no author = "A community contributor").
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
$CMOV = @{}
if (Test-Path "$PSScriptRoot\community-overrides.tsv") { foreach ($l in [IO.File]::ReadAllLines("$PSScriptRoot\community-overrides.tsv", $U8)) { if ($l.Trim() -and -not $l.StartsWith('#')) { $c = $l.Split("`t"); $CMOV[$c[0]] = $c } } }
function CmTitleCase([string]$s) {   # "SATI PRATHA" -> "Sati Pratha"; small words stay lower inside
  $small = @('a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with')
  $w = $s.ToLowerInvariant() -split ' '
  for ($i = 0; $i -lt $w.Count; $i++) { if ($w[$i] -and ($i -eq 0 -or $small -notcontains $w[$i])) { $w[$i] = $w[$i].Substring(0, 1).ToUpperInvariant() + $w[$i].Substring(1) } }
  return ($w -join ' ')
}
function CmHead([string]$s) { return ($s -replace '^[^\p{L}\p{N}"“(]+', '').Trim() }   # a heading without its leading emoji
$CMART = New-Object Collections.Generic.List[object]
$cmFile = "$Repo\data\community\articles.json"
# (ConvertFrom-Json hands an array over whole: unrolled here, or "[]" would be one empty article)
$cmList = if (Test-Path $cmFile) { @(([IO.File]::ReadAllText($cmFile, $U8) | ConvertFrom-Json) | ForEach-Object { $_ }) } else { @() }
foreach ($x in $cmList) {
  $ov = $CMOV[[string]$x.title]
  $paras = @($x.content | ForEach-Object { ([string]$_).Trim() } | Where-Object { $_ -and $_ -notmatch '^[—–-]+\s*End of Document\s*[—–-]+$' })
  $k = 0; $title = ''; $sub = ''
  if ($paras.Count -and $paras[0].Length -lt 90 -and $paras[0] -ceq $paras[0].ToUpperInvariant() -and $paras[0] -match '\p{Lu}') {
    $lead = New-Object Collections.Generic.List[string]
    while ($k -lt $paras.Count -and $lead.Count -lt 3 -and $paras[$k].Length -lt 90 -and $paras[$k] -notmatch '[.:;!?]$' -and $paras[$k] -notmatch '^(PART\b|Source:)') { $lead.Add($paras[$k]); $k++ }
    $title = (CmTitleCase $lead[0]) + $(if ($lead.Count -ge 2) { ': ' + $lead[1] } else { '' }); if ($lead.Count -ge 3) { $sub = $lead[2] }
  } else { $title = CmTitleCase ((([string]$x.title) -replace '^Copy of\s+', '' -replace '[_]+', ' ').Trim()) }
  if ($ov -and $ov.Count -gt 2 -and $ov[2]) { $title = $ov[2] }; if ($ov -and $ov.Count -gt 3 -and $ov[3]) { $sub = $ov[3] }
  $author = if ($ov -and $ov.Count -gt 4 -and $ov[4]) { $ov[4] } elseif (([string]$x.author).Trim()) { ([string]$x.author).Trim() } else { 'A community contributor' }
  $slug = if ($ov -and $ov.Count -gt 1 -and $ov[1]) { $ov[1] } else { (($title.Normalize([Text.NormalizationForm]::FormD) -replace '\p{Mn}', '').ToLowerInvariant() -replace "['’]", '' -replace '[^a-z0-9]+', '-').Trim('-') }
  $body = New-Object Text.StringBuilder; $words = 0; $first = ''
  for ($i = $k; $i -lt $paras.Count; $i++) {
    $p = $paras[$i]
    if ($p -match '^Source:\s*(.+)$') { [void]$body.Append('<p class="cm-src">Source: ' + (Hx $Matches[1]) + "</p>`n"); continue }
    if ($p -match '^PART\s+(\w+)\s*[—–:-]+\s*(.+)$') { [void]$body.Append('<h2>Part ' + (Hx $Matches[1]) + ' — ' + (Hx (CmHead $Matches[2])) + "</h2>`n"); continue }
    if ($p.Length -lt 100 -and $p -notmatch '[.:;!?,]$') { [void]$body.Append('<h3>' + (Hx (CmHead $p)) + "</h3>`n"); continue }
    if (-not $first) { $first = $p }
    $words += @($p -split '\s+' | Where-Object { $_ }).Count
    [void]$body.Append('<p>' + (Hx $p) + "</p>`n")
  }
  $desc = [regex]::Match($first, '^.+?[.!?](?=\s|$)').Value; if (-not $desc) { $desc = $first }
  if ($desc.Length -gt 158) { $desc = $desc.Substring(0, $desc.LastIndexOf(' ', 155)) + '…' }
  $when = [DateTimeOffset]::FromUnixTimeMilliseconds([long]$x.ts).UtcDateTime; $iso = $when.ToString('yyyy-MM-dd', $INV); $dateTxt = $when.ToString('d MMMM yyyy', $INV)
  $mins = [Math]::Max(1, [int][Math]::Round($words / 230.0))
  $path = '/articles/' + $slug; $url = $SITE + $path
  $crumb = Crumbs @(@('Home', '/'), @('Community', '/community'), @($title, $null))
  $sb = New-Object Text.StringBuilder(30000)
  [void]$sb.Append('<main id="main" class="essay-page ref-page">' + "`n<div class=`"essay-wrap`">`n" + $crumb[0] + "`n<article class=`"essay-view cm-article`">`n")
  [void]$sb.Append('<header class="essay-head"><p class="essay-kicker"><a href="/community">Community</a> · <time datetime="' + $iso + '">' + $dateTxt + '</time> · ' + $mins + ' min read</p>' +
    '<h1 class="essay-title">' + (Hx $title) + '</h1>' + $(if ($sub) { '<p class="essay-sub">' + (Hx $sub) + '</p>' } else { '' }) + '<p class="cm-by">By ' + (Hx $author) + '</p>' +
    '<p class="page-share-row"><button type="button" class="sp-share page-share" data-share-text="' + (Hx $title) + '" data-share-title="' + (Hx $title) + '" data-share-heading="Share this article" data-share-url="' + $url + '">Share</button></p></header>' + "`n")
  [void]$sb.Append('<aside class="cm-note"><p>Community articles are written by the Institute''s readers and published as they were submitted, with light formatting. Their views, facts and sources are the author''s own and have not been checked by the Institute. <a href="/contact?topic=correction&amp;page=' + $path + '">Suggest a correction</a> · <a href="/contributors">Write for the Institute</a></p></aside>' + "`n")
  [void]$sb.Append('<div class="essay-body cm-body">' + "`n" + $body.ToString() + "</div>`n")
  [void]$sb.Append('<p class="enc-article-foot"><a class="enc-random-link" href="/community">More from the community &rarr;</a></p>' + "`n</article>`n</div>`n</main>`n")
  $ld = $crumb[1] + ',{"@type":"Article","headline":' + (Js $title) + $(if ($sub) { ',"alternativeHeadline":' + (Js $sub) } else { '' }) + ',"description":' + (Js $desc) + ',"url":' + (Js $url) + ',"mainEntityOfPage":' + (Js $url) +
    ',"inLanguage":"en","datePublished":"' + $iso + '","dateModified":"@@MOD@@","wordCount":' + $words + ',"author":{"@type":"Person","name":' + (Js $author) + '},"publisher":' + $ORG +
    ',"isPartOf":{"@type":"WebSite","name":"The Epoch Institute","url":"' + $SITE + '/"}}'
  Emit $path (Page @{ title = $title + ' — Community — The Epoch Institute'; desc = $desc; path = $path; type = 'article'; ld = $ld; nav = 'community'; body = $sb.ToString() })
  $CMART.Add([pscustomobject]@{ key = [string]$x.title; path = $path; title = $title; author = $author; iso = $iso; excerpt = $(if ($first.Length -gt 180) { $first.Substring(0, $first.LastIndexOf(' ', 178)) + '…' } else { $first }) })
}
# /community: its article cards, each opening the article's page
SetBlock "$Repo\community" 'articles' ('<script>var BUILT_ARTICLES = {' + (($CMART | ForEach-Object { (Js $_.key) + ':{h:' + (Js $_.path) + ',t:' + (Js $_.title) + ',a:' + (Js $_.author) + ',d:' + (Js $_.iso) + ',e:' + (Js $_.excerpt) + '}' }) -join ',') + '};</script>')
Say "community articles: $($CMART.Count)"

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Teachers' corner: /teachers/ (a guide) and printable worksheets on the reading paths (/teachers/path-<slug>) and
# the centuries (/teachers/century-<slug>), wherever the data gives at least one task (two for a century). Every task comes from the data, never from made-up claims: stops or events
# put in order by their first year, people matched to their lifespans, the numbered states of a map named from a word
# bank, glossary terms the texts use, and questions built on each path stop's own "why". The answer key is folded on
# screen; "Print with the answers" (enc-page.js) opens it, and it prints on a page of its own.
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
Say 'teachers corner'
# (WsShuffle, WsSpread, WsItem and WsSteps are defined before the century pages, with Test yourself)
# glossary terms: whole words, case apart; everyday words that are also terms (materials, crops, coins of the realm)
# are left out, and a sheet takes the rarest of those it mentions
$WSSTOP = @{}; foreach ($w in 'Well', 'Talent', 'Theatre', 'Silver', 'Silk', 'Tea', 'Cotton', 'Camel', 'Cattle', 'Copper', 'Bronze', 'Rice', 'Steel', 'Timber', 'Tin', 'Leather', 'Coal', 'Bead', 'Flax', 'Pepper', 'Yang', 'Skat', 'Riesling', 'Terp', 'Vogt', 'Charcoal', 'Cinnamon', 'Cloves', 'Nutmeg', 'Maize', 'Potato', 'Tomato', 'Peanut', 'Groundnut', 'Sorghum', 'Millet', 'Rye', 'Sesame', 'Pulses', 'Indigo', 'Rubber', 'Shawl', 'Kora', 'Tanka', 'Rajab', 'Insulin', 'Gamay', 'Pinot noir', 'Percheron', 'Union Flag', 'Flag of Denmark', 'Iron Curtain', 'Hellanodikai', 'Tin', 'Ebony', 'Natron', 'Phosphate', 'Calabash', 'Benzoin resin', 'Camphor', 'Myrrh', 'Incense', 'Sugarcane', 'Cassava', 'Sweet potato', 'Olive oil', 'Palm oil', 'Oil palm', 'Kola nut', 'Yerba mate', 'Cacao', 'Sling', 'Lance', 'Pike', 'Archery', 'Well') { $WSSTOP[$w] = 1 }
$WSTERMS = New-Object Collections.Generic.List[object]
foreach ($e in $TERMS) {
  if ($WSSTOP.ContainsKey($e.name)) { continue }
  $names = @($e.name) + @($e.aka | Where-Object { ([string]$_).Length -ge 4 })
  $rx = '(?<![\p{L}\p{N}])(?:' + (($names | ForEach-Object { [regex]::Escape(([string]$_ -replace '\s*\([^)]*\)$', '')) }) -join '|') + ')(?![\p{L}\p{N}])'
  $WSTERMS.Add([pscustomobject]@{ e = $e; rx = New-Object Regex ($rx, [Text.RegularExpressions.RegexOptions]::IgnoreCase) })
}
function WsTermsIn([string]$text) { $found = New-Object Collections.Generic.List[object]; foreach ($t in $WSTERMS) { if ($t.rx.IsMatch($text)) { $found.Add($t.e) } }; return $found }
# the sheets' data first (the rarest terms need every sheet's terms), then the pages
$NODEBYP = @{}; foreach ($n in $POL['nodes']) { if ($n['p']) { $NODEBYP[[string]$n['p']] = $n } }
$WSDEG = @{}; foreach ($l in $POL['links']) { $WSDEG[[string]$l['s']] = 1 + [int]$WSDEG[[string]$l['s']]; $WSDEG[[string]$l['t']] = 1 + [int]$WSDEG[[string]$l['t']] }
$SHEETS = New-Object Collections.Generic.List[object]; $TERMDF = @{}
foreach ($p in $RP) {
  $steps = WsSteps $p
  $shT = WsTermsIn (([string]$p['intro']) + ' ' + ((@($p['steps']) | ForEach-Object { [string]$_['why'] }) -join ' '))
  foreach ($t in $shT) { $TERMDF[$t.slug] = 1 + [int]$TERMDF[$t.slug] }
  $SHEETS.Add([pscustomobject]@{ kind = 'path'; slug = 'path-' + [string]$p['slug']; p = $p; steps = $steps; terms = $shT })
}
foreach ($c in $CENTPAGES) {
  $ii = $CENTINFO[$c]
  $evI = @($ii.evs | Where-Object { $_.dates -notmatch '^\s*c\.' } | ForEach-Object { WsItem $_ '' })
  $ppI = @($ii.ppl | ForEach-Object { WsItem $_ '' } | Where-Object { $_.life })
  $txt = ((@($ii.evs | Select-Object -First 12) + @($ii.ppl | Select-Object -First 12)) | ForEach-Object { [EpochBuild.W]::Summary($_.desc, 300) }) -join ' '
  $shT = WsTermsIn $txt; foreach ($t in $shT) { $TERMDF[$t.slug] = 1 + [int]$TERMDF[$t.slug] }
  $SHEETS.Add([pscustomobject]@{ kind = 'century'; slug = 'century-' + $ii.slug; c = $c; ev = $evI; pp = $ppI; terms = $shT })
}
function WsLines([int]$n) { '<span class="ws-lines" aria-hidden="true">' + ('<span></span>' * $n) + '</span>' }
function WsTask([int]$n, [string]$head, [string]$how, [string]$html) { '<section class="ws-task"><h2><span class="ws-n">' + $n + '</span>' + $head + '</h2>' + $(if ($how) { '<p class="ws-how">' + $how + '</p>' } else { '' }) + $html + "</section>`n" }
function WsOrderTask($items, [string]$seed) {   # @(task html, key html)
  $mix = WsShuffle $items $seed
  $t = '<ul class="ws-order">' + (($mix | ForEach-Object { '<li><span class="ws-box" aria-hidden="true"></span><span>' + (Hx $_.name) + '</span></li>' }) -join '') + '</ul>'
  $k = '<ol class="ws-key-list">' + (($items | ForEach-Object { '<li>' + (Hx $_.name) + ' <span>' + (Hx $(if ($_.kind -eq 'person') { 'born ' + $(if ($_.dates -match '^\s*c\.') { 'c. ' } else { '' }) + (Yr $_.y) } elseif ($_.kind -eq 'state') { 'from ' + (Yr $_.y) } else { $_.dates })) + '</span></li>' }) -join '') + '</ol>'
  return @($t, $k)
}
function WsMatchTask($people, [string]$seed) {
  $ds = WsShuffle $people ($seed + '-d')
  $t = '<div class="ws-match"><ol class="ws-ma" type="A">' + (($people | ForEach-Object { '<li>' + (Hx $_.name) + '</li>' }) -join '') + '</ol><ol class="ws-mb">' + (($ds | ForEach-Object { '<li><span class="ws-box" aria-hidden="true"></span>' + (Hx $_.dates) + '</li>' }) -join '') + '</ol></div>'
  $k = '<ol class="ws-key-list" type="A">' + (($people | ForEach-Object { $pi = $_; '<li>' + (Hx $pi.name) + ' <span>' + ([array]::IndexOf(@($ds), $pi) + 1) + ': ' + (Hx $pi.dates) + '</span></li>' }) -join '') + '</ol>'
  return @($t, $k)
}
function WsTermTask($tl) {
  $t = '<ul class="ws-terms">' + (($tl | ForEach-Object { '<li><b>' + (Hx $_.name) + '</b>' + (WsLines 2) + '</li>' }) -join '') + '</ul>'
  $k = '<dl class="ws-key-terms">' + (($tl | ForEach-Object { '<dt>' + (Hx $_.name) + '</dt><dd>' + (Hx ([EpochBuild.W]::FirstSentence($_.desc, 220))) + '</dd>' }) -join '') + '</dl>'
  return @($t, $k)
}
function WsPage($sh, [string]$kicker, [string]$title, [string]$lede, [string]$online, [string]$onlineLbl, $tasks, $keys, [string]$desc) {
  $path = '/teachers/' + $sh.slug; $WSOK[$sh.slug] = 1
  $crumb = Crumbs @(@('Home', '/'), @("Teachers' Corner", '/teachers/'), @($title, $null))
  $sb = New-Object Text.StringBuilder(20000)
  [void]$sb.Append('<main id="main" class="ws-page ref-page">' + "`n<div class=`"ws-wrap`">`n" + $crumb[0] + "`n<article class=`"ws-sheet`">`n")
  [void]$sb.Append('<header class="ws-head"><p class="ws-kicker">' + $kicker + '</p><h1 class="ws-title">' + (Hx $title) + '</h1><p class="ws-lede">' + $lede + '</p>' +
    '<p class="ws-who" aria-hidden="true"><span>Name</span><span>Class</span><span>Date</span></p>' +
    '<p class="ws-tools"><button type="button" class="ws-print" data-key="0">Print the worksheet</button><button type="button" class="ws-print" data-key="1">Print with the answers</button><a href="' + $online + '">' + $onlineLbl + ' &rarr;</a></p></header>' + "`n")
  $n = 0; foreach ($t in $tasks) { $n++; [void]$sb.Append((WsTask $n $t[0] $t[1] $t[2])) }
  [void]$sb.Append('<p class="ws-src">From The Epoch Institute: ' + (Hx ($SITE -replace '^https://', '')) + $online + '. Free to print and copy for use in class.</p>' + "`n")
  [void]$sb.Append('<details class="ws-key" id="answers"><summary>Answer key</summary><div class="ws-key-b"><p class="ws-key-t">Answer key: ' + (Hx $title) + '</p>')
  $n = 0; foreach ($k in $keys) { $n++; if ($k) { [void]$sb.Append('<section><h2><span class="ws-n">' + $n + '</span>' + $k[0] + '</h2>' + $k[1] + '</section>') } }
  [void]$sb.Append("</div></details>`n</article>`n</div>`n</main>`n")
  $ld = $crumb[1] + ',{"@type":"LearningResource","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js ($SITE + $path)) + ',"learningResourceType":"Worksheet","educationalLevel":"Secondary school","inLanguage":"en-GB","isAccessibleForFree":true,"publisher":' + $ORG + '}'
  Emit $path (Page @{ title = $title + " — Teachers' Corner — The Epoch Institute"; desc = $desc; path = $path; type = 'website'; ld = $ld; nav = 'teachers'; body = $sb.ToString() })
}
$wsN = @{ path = 0; century = 0 }; $WSOK = @{}
foreach ($sh in $SHEETS) {
  $shT = @($sh.terms | Sort-Object @{ e = { $TERMDF[$_.slug] } }, @{ e = { $_.name } } | Select-Object -First 5 | Sort-Object { $_.name })
  $tasks = New-Object Collections.Generic.List[object]; $keys = New-Object Collections.Generic.List[object]
  if ($sh.kind -eq 'path') {
    $p = $sh.p; $title = 'Worksheet: ' + [string]$p['title']; $online = '/paths/' + [string]$p['slug']
    $ord = WsSpread $sh.steps 6 10
    if ($ord.Count -ge 3) { $r = WsOrderTask $ord $sh.slug; $tasks.Add(@('Put the stops in order', ('Number the stops from 1 (earliest) to ' + $ord.Count + ' (latest), by when each began: a state&#8217;s founding, a person&#8217;s birth, the date of an event.'), $r[0])); $keys.Add(@('Put the stops in order', $r[1])) }
    $ppl = @($sh.steps | Where-Object { $_.life } | Select-Object -First 6)
    if ($ppl.Count -ge 3) { $r = WsMatchTask $ppl $sh.slug; $tasks.Add(@('Match the people to their dates', 'Write the number of the right dates next to each person. Their pages on the path will help.', $r[0])); $keys.Add(@('Match the people to their dates', $r[1])) }
    if ($shT.Count -ge 2) { $r = WsTermTask $shT; $tasks.Add(@('Key terms', 'The path uses these words. Explain each one in your own words.', $r[0])); $keys.Add(@('Key terms', $r[1])) }
    if (-not $tasks.Count) { Say "  no worksheet for $($sh.slug): no task from the data"; continue }
    # questions built on the path's own reasons for its stops: the first, one from the middle, the last
    $st = $sh.steps.ToArray(); $mi = [int][Math]::Floor($st.Count / 2)
    $qs = @(
      ('Stop 1, <b>' + (Hx $st[0].name) + '</b>. The path begins here because: &#8220;' + (Hx $st[0].why) + '&#8221; What does this stop tell you about how the story began?'),
      ('Stop ' + $st[$mi].n + ', <b>' + (Hx $st[$mi].name) + '</b>: &#8220;' + (Hx $st[$mi].why) + '&#8221; Find one detail on its page that supports this, and one question it leaves open.'),
      ('Stop ' + $st[-1].n + ', <b>' + (Hx $st[-1].name) + '</b>: &#8220;' + (Hx $st[-1].why) + '&#8221; How does this last stop connect to an earlier one?'),
      ('The path sums itself up as: &#8220;' + (Hx ([string]$p['tagline'])) + '&#8221; Which stop shows this best? Explain your choice.'))
    $tasks.Add(@('Think and discuss', '', ('<ol class="ws-qs">' + (($qs | ForEach-Object { '<li><p>' + $_ + '</p>' + (WsLines 3) + '</li>' }) -join '') + '</ol>'))); $keys.Add(@('Think and discuss', '<p class="ws-key-note">Open questions: answers will vary. Good answers use details from the pages of the path.</p>'))
    $lede = Hx ([string]$p['tagline']) + ' A worksheet for the reading path of ' + @($p['steps']).Count + ' stops: read the stops online, then answer.'
    $desc = [EpochBuild.W]::Summary('A printable worksheet for the reading path ' + [string]$p['title'] + ': put the stops in order, match people to their dates, key terms and questions, with an answer key.', 155)
    WsPage $sh 'Worksheet &middot; Reading path' $title $lede $online 'Open the path' $tasks $keys $desc; $wsN.path++
  } else {
    $c = $sh.c; $ii = $CENTINFO[$c]; $ct = CentTitle $c; $title = 'Worksheet: The ' + $ct; $online = '/centuries/' + $ii.slug
    # the map: numbered profiles (else states) alive at mid-century with a known seat, spread out
    $cand = New-Object Collections.Generic.List[object]; $seen = @{}
    foreach ($em in $ii.pw) { $n = $NODEBYP['/empire/' + [EpochBuild.W]::ToSlug([string]$em['name'])]; if ($n -and -not $seen.ContainsKey([string]$n['id'])) { $seen[[string]$n['id']] = 1; $cand.Add($n) } }
    # (a profile only while it still had some strength: the Abbasid caliphs of 1450 were a title in Cairo, not Baghdad)
    $more = @($POL['nodes'] | Where-Object { (Alive $_ $ii.mid) -and -not $seen.ContainsKey([string]$_['id']) -and (-not $_['p'] -or ($EMPURL.ContainsKey([string]$_['p']) -and (PowerAt $EMPURL[[string]$_['p']] $ii.mid) -ge 2)) } | Sort-Object @{ e = { if ($_['p']) { 0 } else { 1 } } }, @{ e = { -[int]$WSDEG[[string]$_['id']] } }, @{ e = { [string]$_['n'] } })
    foreach ($n in $more) { $cand.Add($n) }
    $cand = @($cand | Where-Object { $q = $STATEXY[[string]$_['id']]; $q -and -not $q[2] } | Select-Object -First 60)
    $mapT = $null
    if ($cand.Count -ge 4) {
      # a globe turned to the middle of the best-known twelve (the nearest of the grid's globes); the numbers go to the
      # best-ranked states on its near side, clear of the rim, that keep apart
      $wvx = 0.0; $wvy = 0.0; $wvz = 0.0
      foreach ($n in @($cand | Select-Object -First 12)) { $wl = $STATELL[[string]$n['id']]; $wla = $wl[1] * [Math]::PI / 180; $wlo = $wl[0] * [Math]::PI / 180; $wvx += [Math]::Cos($wla) * [Math]::Cos($wlo); $wvy += [Math]::Cos($wla) * [Math]::Sin($wlo); $wvz += [Math]::Sin($wla) }
      $wsg = GlobeNear ([Math]::Atan2($wvy, $wvx) * 180 / [Math]::PI) ([Math]::Atan2($wvz, [Math]::Sqrt($wvx * $wvx + $wvy * $wvy)) * 180 / [Math]::PI)
      $v0 = [double[]]@(0, 0, 1000, 1000); $WSXY = @{}
      $dmin = $v0[2] * 0.06; $pick = New-Object Collections.Generic.List[object]
      foreach ($n in $cand) { $wl = $STATELL[[string]$n['id']]; $q = GXY $wsg $wl[0] $wl[1]; if ($q[3] -lt 0.42) { continue }; $ok = $true; foreach ($o in $pick) { $qo = $WSXY[[string]$o['id']]; if ([Math]::Sqrt(($q[0] - $qo[0]) * ($q[0] - $qo[0]) + ($q[1] - $qo[1]) * ($q[1] - $qo[1])) -lt $dmin) { $ok = $false; break } }; if ($ok) { $WSXY[[string]$n['id']] = $q; $pick.Add($n); if ($pick.Count -ge 8) { break } } }
      if ($pick.Count -ge 4) {
        $r0 = $v0[2] * 0.024; $pins = New-Object Text.StringBuilder; $i = 0
        foreach ($n in $pick) { $i++; $q = $WSXY[[string]$n['id']]; [void]$pins.Append('<g><circle cx="' + (Fx $q[0]) + '" cy="' + (Fx $q[1]) + '" r="' + (Fx $r0) + '"/><text x="' + (Fx $q[0]) + '" y="' + (Fx ($q[1] + $r0 * 0.42)) + '" font-size="' + (Fx ($r0 * 1.2)) + '">' + $i + '</text></g>') }
        $bank = WsShuffle $pick.ToArray() ($sh.slug + '-map')
        $mapT = @(('<figure class="ws-mapfig">' + (MapGlobe $wsg ('<g class="ws-pins">' + $pins.ToString() + '</g>') ('Globe: ' + $pick.Count + ' numbered states of the world in ' + (Yr $ii.mid)) 'ws-map') + '<figcaption>The world in ' + (Hx (Yr $ii.mid)) + '</figcaption></figure>' +
          '<p class="ws-bank"><b>Word bank:</b> ' + (($bank | ForEach-Object { Hx ([string]$_['n']) }) -join ' &middot; ') + '</p><ol class="ws-blanks">' + (($pick | ForEach-Object { '<li><span class="ws-line1"></span></li>' }) -join '') + '</ol>'),
          ('<ol class="ws-key-list">' + (($pick | ForEach-Object { '<li>' + (Hx ([string]$_['n'])) + ' <span>' + (Hx (Span $_)) + '</span></li>' }) -join '') + '</ol>'))
      }
    }
    if ($mapT) { $tasks.Add(@('Name the states on the map', ('Each number marks the capital or seat of a state that existed in ' + (Hx (Yr $ii.mid)) + '. Write its name from the word bank on the line with the same number.'), $mapT[0])); $keys.Add(@('Name the states on the map', $mapT[1])) }
    $ord = WsSpread $sh.ev 6 3
    if ($ord.Count -ge 3) { $r = WsOrderTask $ord $sh.slug; $tasks.Add(@('Put the events in order', ('Number the events from 1 (earliest) to ' + $ord.Count + ' (latest).'), $r[0])); $keys.Add(@('Put the events in order', $r[1])) }
    $ppl = @($sh.pp | Select-Object -First 6)
    if ($ppl.Count -ge 3) { $r = WsMatchTask $ppl $sh.slug; $tasks.Add(@('Match the people to their dates', 'Write the number of the right dates next to each person. Look them up in the encyclopedia.', $r[0])); $keys.Add(@('Match the people to their dates', $r[1])) }
    if ($shT.Count -ge 2) { $r = WsTermTask $shT; $tasks.Add(@('Key terms', 'These words appear in the entries of this century. Explain each one in your own words.', $r[0])); $keys.Add(@('Key terms', $r[1])) }
    if ($tasks.Count -lt 2) { Say "  no worksheet for $($sh.slug): too little for two tasks"; continue }
    $cs = $CSTAT[$c]
    $qs = @(('In ' + (Hx $ii.dec) + ', ' + $cs.founded.Count.ToString('N0') + ' recorded states were founded and ' + $cs.ended.Count.ToString('N0') + ' came to an end. Choose one of each from the century page. What happened to them?'))
    if ($ii.pw.Count) { $qs += 'The great powers of the age included ' + (ProseList @($ii.pw | Select-Object -First 3 | ForEach-Object { 'the ' + (Hx ([string]$_['name'])) })) + '. Choose one: what made it strong in these hundred years, and what threatened it?' }
    if ($ord.Count -ge 3 -and $ppl.Count -ge 3) { $qs += 'Choose one event from the list and one person. How might they be connected? Use the encyclopedia to find out.' }
    $qs += 'If you could visit one place in the ' + (Hx $c) + ', where would you go, and what would you hope to see?'
    $tasks.Add(@('Think and discuss', '', ('<ol class="ws-qs">' + (($qs | ForEach-Object { '<li><p>' + $_ + '</p>' + (WsLines 3) + '</li>' }) -join '') + '</ol>'))); $keys.Add(@('Think and discuss', '<p class="ws-key-note">Open questions: answers will vary. Good answers name states, people and events from the century page.</p>'))
    $lede = 'A worksheet on ' + (Hx $ii.dec) + ': the states, events and people of the century. Use its page to find the answers.'
    $desc = [EpochBuild.W]::Summary('A printable worksheet on the ' + $c + ': name the states on the map, put events in order, match people to their dates and discuss, with an answer key.', 155)
    WsPage $sh 'Worksheet &middot; History by century' $title $lede $online 'Open the century page' $tasks $keys $desc; $wsN.century++
  }
}
# cultures by region and songs by era (Nov 2026): the same kinds of task, from the profiles' own dates, homelands and
# takeaways, and from the songs' dates and places. A sheet needs at least three cultures or four dated songs.
$wsN.culture = 0; $wsN.song = 0; $WSCULT = New-Object Collections.Generic.List[object]; $WSSONG = New-Object Collections.Generic.List[object]
function WsCultSpan($em) { $a = [int]$em['start']; $s = $(if ($em['circa']) { 'c. ' } else { '' }) + (Yr $a); if ($null -eq $em['end']) { $s + ' to today' } else { $s + ' – ' + $(if ($em['endCirca']) { 'c. ' } else { '' }) + (Yr ([int]$em['end'])) } }
foreach ($reg in @($EMPS | Where-Object { [string]$_['kind'] -eq 'culture' } | ForEach-Object { [string]$_['region'] } | Sort-Object -Unique)) {
  $cs = @($EMPS | Where-Object { [string]$_['kind'] -eq 'culture' -and [string]$_['region'] -eq $reg } | Sort-Object { [int]$_['start'] })
  if ($cs.Count -lt 3) { continue }
  $slug = 'cultures-' + [EpochBuild.W]::ToSlug($reg); $sh = [pscustomobject]@{ slug = $slug }
  $items = @($cs | ForEach-Object { [pscustomobject]@{ name = [string]$_['name']; kind = 'culture'; y = [int]$_['start']; dates = (WsCultSpan $_) } })
  $tasks = New-Object Collections.Generic.List[object]; $keys = New-Object Collections.Generic.List[object]
  $ord = @($items | Select-Object -First 7)
  $r = WsOrderTask $ord $slug; $tasks.Add(@('Put the cultures in order', ('Number the cultures from 1 (the earliest to begin) to ' + $ord.Count + ' (the latest).'), $r[0])); $keys.Add(@('Put the cultures in order', $r[1]))
  # their homelands: the first part of each profile's "Homeland" fact, up to its first colon, semicolon or full stop
  $hm = @($cs | Where-Object { $CMPFACT[[string]$_['name']] -and $CMPFACT[[string]$_['name']]['homeland'] } | Select-Object -First 6 | ForEach-Object { $h = ([string]$CMPFACT[[string]$_['name']]['homeland'] -split '[:;.]')[0].Trim(); [pscustomobject]@{ name = [string]$_['name']; dates = $(if ($h.Length -gt 110) { $h.Substring(0, $h.LastIndexOf(' ', 107)) + '…' } else { $h }) } })
  if ($hm.Count -ge 3) { $r = WsMatchTask $hm ($slug + '-h'); $tasks.Add(@('Match the cultures to their homelands', 'Write the number of the right homeland next to each culture. Their profiles will help.', $r[0])); $keys.Add(@('Match the cultures to their homelands', $r[1])) }
  $qs = @(@($cs | Where-Object { $GLANCE[[string]$_['name']] -and @($GLANCE[[string]$_['name']]['t']).Count } | Select-Object -First 3) | ForEach-Object { '<b>' + (Hx ([string]$_['name'])) + '</b>. Its profile says: &#8220;' + (Hx ([string]@($GLANCE[[string]$_['name']]['t'])[0])) + '&#8221; Find one piece of evidence on the profile for this, and say how we know it.' })
  $qs += 'Choose two of these cultures that lived at the same time. What did they have in common, and what set them apart?'
  $tasks.Add(@('Think and discuss', '', ('<ol class="ws-qs">' + (($qs | ForEach-Object { '<li><p>' + $_ + '</p>' + (WsLines 3) + '</li>' }) -join '') + '</ol>'))); $keys.Add(@('Think and discuss', '<p class="ws-key-note">Open questions: answers will vary. Good answers use details from the profiles.</p>'))
  $title = 'Worksheet: Cultures of ' + $(if ($reg -match '^(Americas|Ancient Near East)$') { 'the ' + $reg } else { $reg })
  $lede = 'A worksheet on ' + $cs.Count + ' cultures of ' + (Hx $(if ($reg -match '^(Americas|Ancient Near East)$') { 'the ' + $reg } else { $reg })) + ', from the ' + (Hx ([string]$cs[0]['name'])) + ' to the ' + (Hx ([string]$cs[-1]['name'])) + '. Read their profiles, then answer.'
  $desc = [EpochBuild.W]::Summary('A printable worksheet on the cultures of ' + $reg + ': put them in order, match them to their homelands and discuss what their profiles say, with an answer key.', 155)
  WsPage $sh 'Worksheet &middot; Cultures' $title $lede ('/profiles?kind=culture&amp;region=' + [uri]::EscapeDataString($reg)) 'Open the cultures' $tasks $keys $desc; $wsN.culture++; $WSCULT.Add(@($slug, $title))
}
foreach ($era in $SONGERA.Keys) {
  $ss = @($SONGS | Where-Object { [string]$_['era'] -eq $era -and -not $_['undated'] -and $_['kids'] } | Sort-Object { [int]$_['year'] })
  if ($ss.Count -lt 4) { continue }
  $slug = 'songs-' + $era; $sh = [pscustomobject]@{ slug = $slug }
  $items = @($ss | ForEach-Object { [pscustomobject]@{ name = [string]$_['title']; kind = 'song'; y = [int]$_['year']; dates = (SongYear $_) } })
  $ord = WsSpread $items 6 $(if ($era -eq 'ancient') { 200 } elseif ($era -eq 'medieval') { 40 } else { 8 })
  if ($ord.Count -lt 4) { continue }
  $tasks = New-Object Collections.Generic.List[object]; $keys = New-Object Collections.Generic.List[object]
  $r = WsOrderTask $ord $slug; $tasks.Add(@('Put the songs in order', ('Number the songs from 1 (the oldest) to ' + $ord.Count + ' (the newest).'), $r[0])); $keys.Add(@('Put the songs in order', $r[1]))
  $pl = @(@(WsShuffle $ss ($slug + '-p')) | Select-Object -First 6 | ForEach-Object { [pscustomobject]@{ name = [string]$_['title']; dates = [string]$_['place'] } })
  $r = WsMatchTask $pl ($slug + '-pl'); $tasks.Add(@('Where was each song made?', 'Write the number of the right place next to each song. Their pages will help.', $r[0])); $keys.Add(@('Where was each song made?', $r[1]))
  $ex = @($ss | Where-Object { $_['text'] } | Select-Object -First 2)
  $qs = @($ex | ForEach-Object { 'Read the words of <b>' + (Hx ([string]$_['title'])) + '</b> on its page (in English if they are in another language). What is the song about, and who might have sung it?' })
  $qs += 'Choose one song and listen to its performance. Which instruments or voices do you hear, and how does the music fit the words?'
  $qs += 'Songs travel: find a song on these pages that was sung far from where it was made, or that gave its tune to another song. How did it travel?'
  $tasks.Add(@('Think and discuss', '', ('<ol class="ws-qs">' + (($qs | ForEach-Object { '<li><p>' + $_ + '</p>' + (WsLines 3) + '</li>' }) -join '') + '</ol>'))); $keys.Add(@('Think and discuss', '<p class="ws-key-note">Open questions: answers will vary. Good answers quote the song pages.</p>'))
  $title = 'Worksheet: Songs of ' + ($SONGERA[$era] -replace '^The ', 'the ')
  $lede = 'A worksheet on ' + $ss.Count + ' songs of ' + (Hx ($SONGERA[$era] -replace '^The ', 'the ')) + ' in Songs in History: when and where they were made, what they say and how they sound.'
  $desc = [EpochBuild.W]::Summary('A printable worksheet on the songs of ' + ($SONGERA[$era] -replace '^The ', 'the ') + ': put them in order, match them to their places and listen, with an answer key.', 155)
  WsPage $sh 'Worksheet &middot; Songs in History' $title $lede ('/songs/?e=' + $era) 'Open the songs' $tasks $keys $desc; $wsN.song++; $WSSONG.Add(@($slug, $title))
}
Say "worksheets: $($wsN.culture) on cultures, $($wsN.song) on songs"
# the guide: how to use the site in class, and every worksheet
$crumb = Crumbs @(@('Home', '/'), @("Teachers' Corner", $null))
$sb = New-Object Text.StringBuilder(40000)
[void]$sb.Append('<main id="main" class="ws-page ref-page">' + "`n<div class=`"ws-wrap ws-guide`">`n" + $crumb[0] + "`n")
[void]$sb.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Teachers&#8217; Corner</h1><p class="ref-lede">Free resources for teaching world history with the Institute: ' + ($wsN.path + $wsN.century + $wsN.culture + $wsN.song) + ' printable worksheets with answer keys on the reading paths, the centuries, the cultures and the songs, and ideas for using the atlas, the timeline and the games in class.</p></header>' + "`n")
[void]$sb.Append('<section class="ws-guide-sec"><h2 class="ref-sec-title">Printable worksheets</h2><p>Each worksheet prints on a few A4 pages and draws only on the Institute&#8217;s pages: pupils read the reading path or the century page, then put stops or events in order, match people to their dates, explain key terms and answer open questions. The century sheets add a map with numbered states to name. The answer key prints on a page of its own: use <b>Print with the answers</b> on the sheet.</p>' +
  '<h3 class="ws-guide-h">Reading paths <span class="n">' + $wsN.path + '</span></h3><ul class="ws-guide-list">' + (($RP | Where-Object { $WSOK.ContainsKey('path-' + $_['slug']) } | ForEach-Object { '<li><a href="/teachers/path-' + $_['slug'] + '">' + (Hx ([string]$_['title'])) + '</a></li>' }) -join '') + '</ul>' +
  '<h3 class="ws-guide-h">Centuries <span class="n">' + $wsN.century + '</span></h3><ul class="ws-guide-list ws-guide-cents">' + (($CENTPAGES | Where-Object { $WSOK.ContainsKey('century-' + (CenturySlug $_)) } | ForEach-Object { '<li><a href="/teachers/century-' + (CenturySlug $_) + '">' + (Hx (CentTitle $_)) + '</a></li>' }) -join '') + '</ul>' +
  '<h3 class="ws-guide-h">Cultures <span class="n">' + $wsN.culture + '</span></h3><ul class="ws-guide-list">' + (($WSCULT | ForEach-Object { '<li><a href="/teachers/' + $_[0] + '">' + (Hx ($_[1] -replace '^Worksheet: ', '')) + '</a></li>' }) -join '') + '</ul>' +
  '<h3 class="ws-guide-h">Songs in History <span class="n">' + $wsN.song + '</span></h3><ul class="ws-guide-list">' + (($WSSONG | ForEach-Object { '<li><a href="/teachers/' + $_[0] + '">' + (Hx ($_[1] -replace '^Worksheet: ', '')) + '</a></li>' }) -join '') + "</ul></section>`n")
[void]$sb.Append('<section class="ws-guide-sec"><h2 class="ref-sec-title">Ideas for the classroom</h2><dl class="ws-ideas">' +
  '<dt><a href="/paths/">Reading paths</a></dt><dd>' + $RP.Count + ' guided routes of five to ten stops, each with a line on why it matters. Set a path as reading before a lesson, or give each group a different stop to present.</dd>' +
  '<dt><a href="/atlas">Atlas</a> and <a href="/timeline">World Timeline</a></dt><dd>On a projector, move the atlas&#8217;s year slider through a century and ask what appears and disappears; the timeline shows which states lived at the same time. <a href="/years/">Year pages</a> collect what happened in a single year.</dd>' +
  '<dt><a href="/today-in-history/">Today in History</a></dt><dd>A page for every day of the year: a quick start to a lesson with the anniversaries of the day.</dd>' +
  '<dt><a href="/games">Games</a> and the <a href="/quiz">daily quiz</a></dt><dd>Order the Ages and Which Came First? practise chronology; Globe Hunt practises geography; History Connections asks pupils to group people, events and works by what links them.</dd>' +
  '<dt>Test yourself, printed</dt><dd>Most profiles, the century pages and the reading paths end with up to five questions drawn from the page itself. <b>Print as a worksheet</b> under them prints the questions with lettered answers and a line for the name, and the answer key with the reasons on a page of its own: a short check after pupils have read the page.</dd>' +
  '<dt><a href="/kids">Kids Corner</a> and Kids mode</dt><dd>For younger pupils: the star in the menu bar switches the whole site to larger text and short versions of the long pages, with the hardest stories folded away.</dd>' +
  '<dt><a href="/research-series">Research Series</a> and <a href="/speeches/">Great Speeches</a></dt><dd>For older students: essays that compare empires across five thousand years, and speeches with their setting and, where it is free, the full text.</dd>' +
  "</dl></section>`n")
[void]$sb.Append('<section class="ws-guide-sec"><h2 class="ref-sec-title">Ages and levels</h2><p>The worksheets suit pupils of about eleven to sixteen. For younger classes, use Kids mode and the <a href="/kids">Kids Corner</a>; older students can follow the references at the end of each profile and the works listed in the essays.</p></section>' + "`n")
[void]$sb.Append('<section class="ws-guide-sec"><h2 class="ref-sec-title">Citing the Institute and using its pictures</h2><p>Every page offers a ready-made citation (APA, MLA, Chicago and Harvard) under <b>Cite this page</b>. The pictures come from Wikimedia Commons under free licences; their authors and licences are listed under <a href="/credits/">Picture credits</a>: give that credit when you reuse a picture. The states register and the power curves are free to download from <a href="/dataset">Open Data</a> for projects of your own.</p><p>Spotted a mistake, or have an idea for a worksheet? <a href="/contact?topic=suggest&amp;page=/teachers/">Tell us</a>.</p></section>' + "`n")
[void]$sb.Append("</div>`n</main>`n")
$title = "Teachers' Corner: Free History Worksheets and Classroom Ideas — The Epoch Institute"
$desc = 'Free printable world history worksheets with answer keys on the reading paths and the centuries, and ideas for teaching with the atlas, timeline and games.'
Emit '/teachers/' (Page @{ title = $title; desc = $desc; path = '/teachers/'; type = 'website'; ld = ($crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js "$SITE/teachers/") + ',"audience":{"@type":"EducationalAudience","educationalRole":"teacher"}}'); nav = 'teachers'; body = $sb.ToString() })
Say "teachers corner: $($wsN.path) path and $($wsN.century) century worksheets"

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Years: /years/<y> and /years/ (the years were gathered before the entry pages), data/years.json (the atlas and the
# 404 page find the nearest year with it)
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
Say 'year pages'
# the register as arrays for the year maps (WorldDots in C#: one map per year page)
$nN = $POL['nodes'].Count
$aS = New-Object 'double[]' $nN; $aE = New-Object 'double[]' $nN; $aX = New-Object 'double[]' $nN; $aYv = New-Object 'double[]' $nN; $aPl = New-Object 'bool[]' $nN; $aPr = New-Object 'bool[]' $nN
for ($i = 0; $i -lt $nN; $i++) {
  $n = $POL['nodes'][$i]; $aS[$i] = if ($null -eq $n['s']) { [double]::NaN } else { [double]$n['s'] }; $aE[$i] = if ($null -eq $n['e']) { [double]::NaN } else { [double]$n['e'] }
  $q = $STATEW[[string]$n['id']]; if ($q -and -not $q[2]) { $aPl[$i] = $true; $aX[$i] = [double]$q[0]; $aYv[$i] = [double]$q[1] }; $aPr[$i] = [bool]$n['p']
}
# a day event's description with its gold links, as the day pages wrote it to data/days (also in -SkipEntries builds)
$DAYJ = @{}
function DayEvHtml([string]$k, [string]$title) {
  if (-not $DAYJ.ContainsKey($k)) { $f = "$Repo\data\days\$k.json"; $DAYJ[$k] = if (Test-Path $f) { ReadJson $f } else { $null } }
  if ($DAYJ[$k]) { foreach ($x in $DAYJ[$k]['events']) { if ([string]$x['title'] -eq $title) { return [string]$x['html'] } } }
  return $null
}
# a picture of the thing itself (no maps, diagrams, flags or arms): a painting or photograph, which on Commons is a
# JPEG (battle maps and diagrams are PNG, GIF or SVG, whatever their names say)
function GoodPic([string]$img) { if (-not $img) { return $false }; $src = PicSource $img; if ($src -and $src -notmatch '(?i)\.jpe?g$') { return $false }; return -not ((PicIsChart $src) -or $src -match '(?i)(?<![a-z])(flag|flags|coat[_ ]of[_ ]arms|emblem|seal)(?![a-z])') }
function DayEvPic($ev) { foreach ($lk in @($ev['links'])) { if ($lk -and $BY.ContainsKey([string]$lk[0])) { $o = $BY[[string]$lk[0]]; if (GoodPic $o.img) { return $o } } }; return $null }
function MdLabel([int]$md) { "$($md % 100) $($MONTHS[[int][Math]::Floor($md / 100) - 1])" }
function MdKey([int]$md) { ([int][Math]::Floor($md / 100)).ToString('00') + '-' + ($md % 100).ToString('00') }
function YrTile($o, [string]$note) { '<li><a href="/encyclopedia/' + $o.slug + '">' + $(if ($o.img) { '<img src="' + (ThumbOf $o.img) + '" alt="" loading="lazy" width="44" height="44">' } else { (PhSpan $o) }) + '<span><span class="nm">' + (Hx $o.name) + '</span><span class="tp">' + (Hx $note) + '</span></span></a></li>' }
function TileList($items, [string]$noteKind) {   # entry tiles, the 24 best known first, the rest folded
  $all = @($items | Sort-Object @{ e = { $ESCORE[$_.slug] }; Descending = $true }, @{ e = { $_.i } })
  $f = { param($o) YrTile $o $(if ($noteKind -eq 'dates') { $o.dates } else { (TypeLine $o) -replace ' · .*$', '' }) }
  $h = '<ul class="enc-seealso">' + (($all | Select-Object -First 24 | ForEach-Object { & $f $_ }) -join '') + '</ul>'
  if ($all.Count -gt 24) { $h += '<details class="cen-all"><summary>Show all ' + $all.Count + '</summary><ul class="enc-seealso">' + (($all | Select-Object -Skip 24 | ForEach-Object { & $f $_ }) -join '') + '</ul></details>' }
  return $h
}
function StateList($lst) {
  if ($lst.Count -gt 40) { return '<ul class="ref-cent-list cen-states">' + (($lst | Select-Object -First 40 | ForEach-Object { StateItem $_ }) -join '') + '</ul><details class="cen-all"><summary>Show all ' + $lst.Count + '</summary><ul class="ref-cent-list cen-states">' + (($lst | Select-Object -Skip 40 | ForEach-Object { StateItem $_ }) -join '') + '</ul></details>' }
  return '<ul class="ref-cent-list cen-states">' + (($lst | ForEach-Object { StateItem $_ }) -join '') + '</ul>'
}
function IsoY([int]$yv) { if ($yv -gt 0) { $yv.ToString('0000') } elseif ($yv -eq -1) { '0000' } else { '-' + ((-$yv) - 1).ToString('0000') } }
function Plural([int]$n, [string]$one, [string]$many) { if ($n -eq 1) { "1 $one" } else { "$($n.ToString('N0')) $many" } }
$nYrEv = 0; $nYThin = 0
for ($yi = 0; $yi -lt $YEARLIST.Count; $yi++) {
  $yv = [int]$YEARLIST[$yi]; $yb = $YEARB[$yv]; $label = YearLabel $yv; $slug = [EpochBuild.W]::YearSlug($yv); $path = '/years/' + $slug; $cy = Century $yv
  # events: the day events and the entries dated to the year, by month and day where known, then the best known
  $rows = New-Object Collections.Generic.List[object]
  foreach ($de in $yb.days) {
    $sc = 0; foreach ($lk in @($de[1]['links'])) { if ($lk -and $ESCORE.ContainsKey([string]$lk[0]) -and $ESCORE[[string]$lk[0]] -gt $sc) { $sc = $ESCORE[[string]$lk[0]] } }
    $rows.Add([pscustomobject]@{ md = ([int]$de[0].Substring(0, 2) * 100 + [int]$de[0].Substring(3, 2)); sc = $sc + 5; k = $de[0]; ev = $de[1]; e = $null; t = [string]$de[1]['title'] })
  }
  foreach ($o in $yb.ents) { if (-not (YCovered $yb $o)) { $rows.Add([pscustomobject]@{ md = [EpochBuild.W]::MonthDay($o.dates); sc = $ESCORE[$o.slug]; k = $null; ev = $null; e = $o; t = $o.name }) } }
  $evRows = @(@($rows | Where-Object { $_.md } | Sort-Object md, @{ e = { $_.sc }; Descending = $true }) + @($rows | Where-Object { -not $_.md } | Sort-Object @{ e = { $_.sc }; Descending = $true }, t))
  $began = @($yb.began | Where-Object { -not (YCovered $yb $_) }); $ended = @($yb.ended | Where-Object { -not (YCovered $yb $_) })
  $sf = @($yb.sf | Sort-Object @{ e = { [string]$_['n'] } }); $se = @($yb.se | Sort-Object @{ e = { [string]$_['n'] } })
  $yd = [EpochBuild.W]::YearDots($aS, $aE, $aX, $aYv, $aPl, $aPr, [double]$yv)
  $nEvAll = $evRows.Count + $yb.gl.Count + $began.Count + $ended.Count; $nYrEv += $nEvAll
  $crumb = Crumbs @(@('Home', '/'), @('Year by Year', '/years/'), @($label, $null))
  $sb = New-Object Text.StringBuilder(30000)
  [void]$sb.Append('<main id="main" class="yr-page yr-year ref-page">' + "`n<div class=`"yr-wrap`">`n" + $crumb[0] + "`n")
  $parts = @(); if ($nEvAll) { $parts += Plural $nEvAll 'event' 'events' }; if ($yb.born.Count) { $parts += Plural $yb.born.Count 'birth' 'births' }; if ($yb.died.Count) { $parts += Plural $yb.died.Count 'death' 'deaths' }
  if ($yb.wks.Count) { $parts += Plural $yb.wks.Count 'work' 'works' }; if ($sf.Count) { $parts += (Plural $sf.Count 'state' 'states') + ' founded' }; if ($se.Count) { $parts += $(if ($sf.Count) { [string]$se.Count + ' that came to an end' } else { (Plural $se.Count 'state' 'states') + ' that came to an end' }) }
  $lede = (Hx $label) + ' in world history: ' + (ProseList $parts) + '. ' + (Plural ([int]$yd[2]) 'recorded state' 'recorded states') + ' existed that year.'
  [void]$sb.Append('<header class="ref-head yr-head"><p class="cty-kicker">Year by year · ' + (CentLink $cy (CentTitle $cy)) + '</p><h1 class="research-title">' + (Hx $label) + '</h1><p class="ref-lede">' + $lede + "</p></header>`n")
  $i0 = [Math]::Max(0, $yi - 4); $i1 = [Math]::Min($YEARLIST.Count - 1, $yi + 4)
  [void]$sb.Append('<nav class="ref-letters yr-near" aria-label="Nearby years">' + (($i0..$i1 | ForEach-Object { $z = [int]$YEARLIST[$_]; '<a href="' + (YearHref $z) + '"' + $(if ($z -eq $yv) { ' aria-current="page"' } else { '' }) + '>' + (Hx (YearLabel $z)) + '</a>' }) -join '') + "</nav>`n")
  if ($evRows.Count) {
    [void]$sb.Append('<section><h2 class="ref-sec-title">Events</h2><ol class="day-events yr-events">')
    foreach ($r in $evRows) {
      if ($r.ev) {
        $ev = $r.ev; $html = DayEvHtml $r.k $r.t; if (-not $html) { $html = Hx ([string]$ev['description']) }; $pic = DayEvPic $ev
        $tags = ''; if ($ev['profile']) { $tags += '<a class="tih-tag tih-tag-profile" href="' + (Hx ([string]$ev['profile'][1])) + '">' + (Hx ([string]$ev['profile'][0])) + '</a>' }
        foreach ($lk in @($ev['links'])) { if ($lk -and $BY.ContainsKey([string]$lk[0])) { $tags += '<a class="tih-tag enc-link" href="/encyclopedia/' + $lk[0] + '">' + (Hx ([string]$lk[1])) + '</a>' } }
        $when = '<a href="/today-in-history/' + (DaySlug $r.k) + '">' + (DayLabel $r.k) + '</a>'; $head = Hx $r.t; $desc = $html
      } else {
        $o = $r.e; $pic = if (GoodPic $o.img) { $o } else { $null }; $tags = ''
        $kindL = if ($o.conflict) { TagLabel $o } else { 'Event' }
        $when = $(if ($r.md -and $HIST.ContainsKey((MdKey $r.md))) { '<a href="/today-in-history/' + (DaySlug (MdKey $r.md)) + '">' + (MdLabel $r.md) + '</a> · ' } elseif ($r.md) { (MdLabel $r.md) + ' · ' } else { '' }) + (Hx $kindL)
        $head = '<a href="/encyclopedia/' + $o.slug + '">' + (Hx $o.name) + '</a>'; $desc = Hx ([EpochBuild.W]::FirstSentence($o.desc, 260))
      }
      $thumb = if ($pic) { '<a class="tih-event-thumb" href="/encyclopedia/' + $pic.slug + '" tabindex="-1" aria-hidden="true"><img src="' + (Hx $pic.img) + '" alt="" loading="lazy" width="168" height="112"></a>' } else { '' }
      [void]$sb.Append('<li class="tih-event-card' + $(if ($pic) { ' tih-has-thumb' } else { '' }) + '">' + $thumb + '<div class="tih-event-main"><p class="tih-event-year">' + $when + '</p><h3 class="tih-event-title">' + $head + '</h3><p class="tih-event-desc">' + $desc + '</p>' + $(if ($tags) { '<div class="tih-tags">' + $tags + '</div>' } else { '' }) + '</div></li>')
    }
    [void]$sb.Append("</ol></section>`n")
  }
  [void]$sb.Append('<figure class="cen-map yr-map">' + (MapWorld ([string]$yd[0]) "The world as two globes: states that existed in $label" '') +
    '<figcaption><span class="map-key"><i class="k-p"></i>Profile</span><span class="map-key"><i class="k-s"></i>State</span><span>' + $yd[1] + ' states with a known seat in ' + (Hx $label) + '</span><a href="/atlas?year=' + $yv + '">Open the atlas at ' + (Hx $label) + ' &rarr;</a></figcaption></figure>' + "`n")
  if ($yb.gl.Count) {
    [void]$sb.Append('<section><h2 class="ref-sec-title">In the profiles</h2><ul class="yr-prof">')
    foreach ($g in $yb.gl) { [void]$sb.Append('<li><a class="yr-prof-n" href="' + (ProfUrl ([string]$g[0])) + '">' + (LogoImg ([string]$g[0]) 28) + '<span>' + (Hx ([string]$g[0])) + '</span></a><span class="yr-prof-t">' + (Hx ([string]$g[1])) + '</span></li>') }
    [void]$sb.Append("</ul></section>`n")
  }
  if ($began.Count -or $ended.Count) {
    [void]$sb.Append('<section><h2 class="ref-sec-title">Wars and longer events</h2><ul class="enc-seealso">' + (($began | ForEach-Object { YrTile $_ ('Began · ' + $_.dates) }) -join '') + (($ended | ForEach-Object { YrTile $_ ('Ended · ' + $_.dates) }) -join '') + "</ul></section>`n")
  }
  if ($yb.born.Count) { [void]$sb.Append('<section><h2 class="ref-sec-title">Born in ' + (Hx $label) + ' <span class="n">' + $yb.born.Count + '</span></h2>' + (TileList $yb.born 'dates') + "</section>`n") }
  if ($yb.died.Count) { [void]$sb.Append('<section><h2 class="ref-sec-title">Died in ' + (Hx $label) + ' <span class="n">' + $yb.died.Count + '</span></h2>' + (TileList $yb.died 'dates') + "</section>`n") }
  if ($yb.wks.Count) { [void]$sb.Append('<section><h2 class="ref-sec-title">Works <span class="n">' + $yb.wks.Count + '</span></h2>' + (TileList $yb.wks 'kind') + "</section>`n") }
  if ($sf.Count) { [void]$sb.Append('<section><h2 class="ref-sec-title">States founded <span class="n">' + $sf.Count + '</span></h2>' + (StateList $sf) + "</section>`n") }
  if ($se.Count) { [void]$sb.Append('<section><h2 class="ref-sec-title">States that came to an end <span class="n">' + $se.Count + '</span></h2>' + (StateList $se) + "</section>`n") }
  if ($yb.sp.Count) { [void]$sb.Append('<section><h2 class="ref-sec-title">Great speeches</h2><div class="enc-mentions">' + (($yb.sp | ForEach-Object { '<a href="/speeches/' + $_['slug'] + '">' + (Hx ([string]$_['title'])) + '<span class="secs">' + (Hx ([string]$_['speaker'])) + '</span></a>' }) -join '') + "</div></section>`n") }
  $pv = if ($yi -gt 0) { [int]$YEARLIST[$yi - 1] } else { $null }; $nx = if ($yi -lt $YEARLIST.Count - 1) { [int]$YEARLIST[$yi + 1] } else { $null }
  [void]$sb.Append('<nav class="ref-prevnext" aria-label="Neighbouring years">' + $(if ($null -ne $pv) { '<a class="prev" rel="prev" href="' + (YearHref $pv) + '"><span class="lbl">&larr; Earlier year</span><span class="nm">' + (Hx (YearLabel $pv)) + '</span></a>' } else { '' }) +
    $(if ($null -ne $nx) { '<a class="next" rel="next" href="' + (YearHref $nx) + '"><span class="lbl">Later year &rarr;</span><span class="nm">' + (Hx (YearLabel $nx)) + '</span></a>' } else { '' }) + "</nav>`n")
  [void]$sb.Append('<p class="enc-article-foot"><a class="enc-random-link" href="/years/">All years &rarr;</a>' + $(if ($CENTSET.ContainsKey($cy)) { ' <a class="enc-random-link" href="/centuries/' + (CenturySlug $cy) + '">The ' + (Hx $cy) + ' &rarr;</a>' } else { '' }) + "</p>`n")
  [void]$sb.Append((CiteBox $label ($SITE + $path) 'The Epoch Institute, Year by Year') + "`n</div>`n</main>`n")
  $top = @($evRows | Sort-Object @{ e = { $_.sc }; Descending = $true } | Select-Object -First 3 | ForEach-Object { $_.t })
  $title = "What Happened in $label`? Events, Births and Deaths — The Epoch Institute"
  $desc = [EpochBuild.W]::Summary("$label in world history: " + $(if ($top.Count) { ($top -join '; ') + '. ' } else { '' }) + 'The events, births and deaths of the year, the states founded and ended, and a map of the world.', 155)
  $ld = $crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js ($SITE + $path)) + ',"temporalCoverage":' + (Js (IsoY $yv)) + ',"isPartOf":{"@type":"WebSite","name":"The Epoch Institute","url":"' + $SITE + '/"}}'
  $yw = WordsIn ([regex]::Replace($sb.ToString(), '(?s)<nav.*?</nav>|<script.*?</script>|<details class="ref-cite">.*?</details>', ' '))   # a year with little on it: noindex (as the thin entries)
  if ($yw -lt $THINY) { $nYThin++ }
  Emit $path (Page @{ title = $title; desc = $desc; path = $path; type = 'website'; ld = $ld; nav = 'years'; noindex = ($yw -lt $THINY); body = $sb.ToString() })
}
# index: the years by century, and a box that goes to the nearest year with a page
$byCent = [ordered]@{}; foreach ($z in $YEARLIST) { $c = Century ([int]$z); if (-not $byCent.Contains($c)) { $byCent[$c] = New-Object Collections.Generic.List[int] }; $byCent[$c].Add([int]$z) }
$crumb = Crumbs @(@('Home', '/'), @('Year by Year', $null))
$sb = New-Object Text.StringBuilder(60000)
[void]$sb.Append('<main id="main" class="yr-page ref-page">' + "`n<div class=`"yr-wrap`">`n" + $crumb[0] + "`n")
[void]$sb.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Year by Year</h1><p class="ref-lede">' + $YEARLIST.Count.ToString('N0') + ' years of world history with a page of their own, from ' + (Hx (YearLabel $YEARLIST[0])) + ' to ' + (Hx (YearLabel $YEARLIST[-1])) + ': the events of each year, the people born and the people who died, the states founded and ended, and a map of the world.</p></header>' + "`n")
[void]$sb.Append('<form class="yr-jump" id="yr-jump" role="search" action="/years/"><label for="yr-in">Go to a year</label><input id="yr-in" type="number" min="1" max="' + $YEAR + '" inputmode="numeric" placeholder="1453"><select id="yr-era" aria-label="Era"><option value="ce">CE</option><option value="bce">BCE</option></select><button type="submit">Go</button><span class="yr-jump-note">No page for a year? You land on the nearest one.</span></form>' + "`n")
[void]$sb.Append('<nav class="ref-letters ref-centuries" aria-label="Centuries">' + (($byCent.Keys | ForEach-Object { '<a href="#' + (CenturySlug $_) + '">' + (Hx ($_ -replace ' century', ' c.')) + '</a>' }) -join '') + "</nav>`n")
foreach ($c in $byCent.Keys) {
  [void]$sb.Append('<section class="ref-group" id="' + (CenturySlug $c) + '"><h2>' + (CentLink $c (CentTitle $c)) + ' <span class="n">' + $byCent[$c].Count + '</span></h2><ul class="cty-chips yr-chips">' + (($byCent[$c] | ForEach-Object { '<li><a href="' + (YearHref $_) + '">' + (Hx (YearLabel $_)) + '</a></li>' }) -join '') + "</ul></section>`n")
}
[void]$sb.Append("<script>(function(){var f=document.getElementById('yr-jump');if(!f)return;var Y=[].map.call(document.querySelectorAll('.yr-chips a'),function(a){var m=a.getAttribute('href').match(/\/years\/(\d+)(-bce)?`$/);return m?(m[2]?-m[1]:+m[1]):null;}).filter(function(v){return v!==null;});f.addEventListener('submit',function(e){e.preventDefault();var v=parseInt(document.getElementById('yr-in').value,10);if(!v||v<1||!Y.length)return;if(document.getElementById('yr-era').value==='bce')v=-v;var b=Y[0];Y.forEach(function(z){if(Math.abs(z-v)<Math.abs(b-v))b=z;});location.href='/years/'+(b<0?(-b)+'-bce':b);});})();</script>`n")
[void]$sb.Append("</div>`n</main>`n")
$title = 'Year by Year: ' + $YEARLIST.Count.ToString('N0') + ' Years of World History — The Epoch Institute'
$desc = [EpochBuild.W]::Summary("$($YEARLIST.Count.ToString('N0')) years of world history, from $(YearLabel $YEARLIST[0]) to $(YearLabel $YEARLIST[-1]), each with its events, births and deaths, the states founded and ended, and a world map.", 155)
Emit '/years/' (Page @{ title = $title; desc = $desc; path = '/years/'; type = 'website'; ld = ($crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js "$SITE/years/") + '}'); nav = 'years'; body = $sb.ToString() })
$yearsJs = '[' + ($YEARLIST -join ',') + "]`n"; $YEARSV = [EpochBuild.W]::Sha1($yearsJs).Substring(0, 10)
if ([EpochBuild.W]::WriteIfChanged("$Repo\data\years.json", $yearsJs)) { $NWRITE++ }
$t = [IO.File]::ReadAllText("$Repo\atlas", $U8); $t2 = [regex]::Replace($t, 'data/years\.json\?v=[0-9a-f]*', "data/years.json?v=$YEARSV"); if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\atlas", $t2)) { $NWRITE++ }
# Songs on the atlas (4 Nov 2026): data/songs-by-country.json {country page slug: [[song slug, title, year label]]}, from
# each song's place (the last present-day country named in it, by any of its names, as a whole word), oldest first;
# atlas.js lists them as "Songs from here" when "What was here?" finds the country (ATLAS_SONGS_SRC, stamped below)
$sbcNames = New-Object Collections.Generic.List[object]
foreach ($k in $CTRY.Keys) { $cn = [string]$CTRY[$k]['n']; if ($CPAGE.ContainsKey($cn)) { $sbcNames.Add(@($k, $CPAGE[$cn])) } }
$sbc = [ordered]@{}; $sbcN = 0
foreach ($so in @($SONGS | Sort-Object { [int]$_['year'] })) {
  $pl = [string]$so['place']; if (-not $pl) { continue }; $best = $null; $bestAt = -1
  foreach ($nm in $sbcNames) { $mm = [regex]::Matches($pl, '(?<![\p{L}])' + [regex]::Escape($nm[0]) + '(?![\p{L}])'); if ($mm.Count -and $mm[$mm.Count - 1].Index -gt $bestAt) { $bestAt = $mm[$mm.Count - 1].Index; $best = $nm[1] } }
  if (-not $best) { continue }
  if (-not $sbc.Contains($best)) { $sbc[$best] = New-Object Collections.Generic.List[string] }
  $sbc[$best].Add('[' + (Js ([string]$so['slug'])) + ',' + (Js ([string]$so['title'])) + ',' + (Js (SongYear $so)) + ']'); $sbcN++
}
$sbcText = '{' + ((@($sbc.Keys | ForEach-Object { (Js $_) + ':[' + ($sbc[$_] -join ',') + ']' })) -join ',') + "}`n"
if ([EpochBuild.W]::WriteIfChanged("$Repo\data\songs-by-country.json", $sbcText)) { $NWRITE++ }
$SBCV = [EpochBuild.W]::Sha1($sbcText).Substring(0, 10)
$t = [IO.File]::ReadAllText("$Repo\atlas", $U8); $t2 = [regex]::Replace($t, 'data/songs-by-country\.json\?v=[0-9a-f]*', "data/songs-by-country.json?v=$SBCV"); if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\atlas", $t2)) { $NWRITE++ }
Say "songs on the atlas: $sbcN songs in $($sbc.Count) countries"
Say "year pages: $($YEARLIST.Count), events on them: $nYrEv, under $THINY words (noindex): $nYThin"

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# People: /people/<century>, /people/, and people-data.js for the "who lived when" chart on /people/
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
Say 'people pages'
$BREG = @([regex]::Matches([regex]::Match([IO.File]::ReadAllText("$Repo\shared-data.js", $U8), 'const REGIONS = \[([^\]]*)\]').Groups[1].Value, '"([^"]+)"') | ForEach-Object { $_.Groups[1].Value })
$BREGIX = @{}; for ($i = 0; $i -lt $BREG.Count; $i++) { $BREGIX[$BREG[$i]] = $i }
$EREG = @{}; $EKIND = @{}; foreach ($em in $EMPS) { $EREG[[string]$em['name']] = [string]$em['region']; $EKIND[[string]$em['name']] = $(if ($em['kind']) { [string]$em['kind'] } else { 'polity' }) }
# regions set by hand where the rule below misleads (scripts/entry-regions.tsv: slug, region, why)
$EREGFIX = @{}
if (Test-Path "$Repo\scripts\entry-regions.tsv") { foreach ($erLine in [IO.File]::ReadAllLines("$Repo\scripts\entry-regions.tsv", $U8)) { if (-not $erLine.Trim() -or $erLine.StartsWith('#')) { continue }; $erF = $erLine.Split("`t"); if (-not $BREGIX.ContainsKey($erF[1])) { throw "entry-regions.tsv: unknown region '$($erF[1])' for $($erF[0])" }; if (-not $BY.ContainsKey($erF[0])) { throw "entry-regions.tsv: no entry $($erF[0])" }; $EREGFIX[$erF[0]] = $erF[1] } }
# a person's region: the hand-set one, else the one most of the profiles of states, empires, religions and languages
# that mention them belong to, else most of the state histories, else the cultures that name them, else the movements.
# A culture's or movement's region is where it lived or began, not where everyone it names did (Abolitionism, begun in
# Britain, would make Frederick Douglass European), so they only place people nothing else does. make-home-data.ps1
# reads an entry's region for the search filters and the quiz the same way.
function PersonRegion($e) {
  if ($EREGFIX.ContainsKey($e.slug)) { return $EREGFIX[$e.slug] }
  foreach ($tier in 'profiles', 'states', 'culture', 'movement') {
    $cnt = @{}; $ord = New-Object Collections.Generic.List[string]
    if ($tier -eq 'states') { if ($ESM -and $ESM[$e.slug]) { foreach ($st in @($ESM[$e.slug][1])) { $nd = $NODE[[string]$st[0]]; if ($nd) { $rr = [string]$nd['b']; if ($BREGIX.ContainsKey($rr)) { $cnt[$rr] = 1 + [int]$cnt[$rr]; if (-not $ord.Contains($rr)) { $ord.Add($rr) } } } } } }
    else {
      foreach ($pm in $e.emp) {
        $k = $EKIND[[string]$pm['name']]; if (-not $k -or $(if ($tier -eq 'profiles') { $k -in 'culture', 'movement', 'government', 'ideology', 'work', 'life', 'city', 'battle', 'fiction', 'myth' } else { $k -ne $tier })) { continue }
        $rr = $EREG[[string]$pm['name']]; if ($rr -and $BREGIX.ContainsKey($rr)) { $cnt[$rr] = 1 + [int]$cnt[$rr]; if (-not $ord.Contains($rr)) { $ord.Add($rr) } }
      }
    }
    $best = $null; $most = 0; foreach ($rr in $ord) { if ($cnt[$rr] -gt $most) { $most = $cnt[$rr]; $best = $rr } }
    if ($best) { return $best }
  }
  return $null
}
$PPL = New-Object Collections.Generic.List[object]
foreach ($e in $ENT) { if ($e.type -eq 'person') { $PPL.Add([pscustomobject]@{ e = $e; sp = $EYRS[$e.slug]; c = $ENTCENT[$e.slug]; r = (PersonRegion $e); k = (SpanKind $e.dates); sc = $ESCORE[$e.slug] }) } }
$PBYC = @{}; foreach ($pp in $PPL) { if ($pp.c -and $CENTSET.ContainsKey($pp.c)) { if (-not $PBYC.ContainsKey($pp.c)) { $PBYC[$pp.c] = New-Object Collections.Generic.List[object] }; $PBYC[$pp.c].Add($pp) } }
$PCENTS = @($CENTPAGES | Where-Object { $PBYC.ContainsKey($_) -and $PBYC[$_].Count -ge 5 })
$PCINFO = @{}
# the regions with a people page (/people/<region>, below), so the century pages can link them
$PREGS = @($BREG | Where-Object { $rr = $_; @($PPL | Where-Object { $_.r -eq $rr -and $_.c }).Count -ge 20 })
function PRegSlug([string]$r) { (($r -replace '&', 'and').ToLowerInvariant() -replace '[^a-z0-9]+', '-').Trim('-') }
for ($pi3 = 0; $pi3 -lt $PCENTS.Count; $pi3++) {
  $c = $PCENTS[$pi3]; $slug = CenturySlug $c; $path = '/people/' + $slug; $ct = CentTitle $c
  $lst = @($PBYC[$c] | Sort-Object @{ e = { $_.sc }; Descending = $true }, @{ e = { $_.e.i } })
  $PCINFO[$c] = @{ n = $lst.Count; top = @($lst | Select-Object -First 3 | ForEach-Object { $_.e.name }) }
  $crumb = Crumbs @(@('Home', '/'), @('People', '/people/'), @($ct, $null))
  $sb = New-Object Text.StringBuilder(80000)
  [void]$sb.Append('<main id="main" class="pp-page ref-page">' + "`n<div class=`"pp-wrap`">`n" + $crumb[0] + "`n")
  $nPic = @($lst | Where-Object { $_.e.img }).Count
  [void]$sb.Append('<header class="ref-head cen-head"><p class="cty-kicker">People · ' + (Hx ((CentDecades $c).Substring(0, 1).ToUpperInvariant() + (CentDecades $c).Substring(1))) + '</p><h1 class="research-title">People of the ' + (Hx $ct) + '</h1><p class="ref-lede">' + $lst.Count.ToString('N0') + ' people whose working lives fell in the ' + (Hx $c) + $(if ($nPic) { ', ' + $nPic.ToString('N0') + ' of them with a portrait or picture' } else { '' }) + '. They are grouped by region, the best known first.</p></header>' + "`n")
  [void]$sb.Append('<nav class="ref-letters ref-centuries" aria-label="Centuries">' + (($PCENTS | ForEach-Object { '<a href="/people/' + (CenturySlug $_) + '"' + $(if ($_ -eq $c) { ' aria-current="page"' } else { '' }) + '>' + (Hx ($_ -replace ' century', ' c.')) + '</a>' }) -join '') + "</nav>`n")
  $ch = @($lst | Where-Object { $_.sp -and $_.sp[1] -gt $_.sp[0] -and $_.k -le 2 } | Select-Object -First 40 | Sort-Object @{ e = { $_.sp[0] } }, @{ e = { $_.e.name } })
  if ($ch.Count -ge 5) { [void]$sb.Append('<section><h2 class="ref-sec-title">Who lived when</h2>' + (LifeChart $ch ('The ' + $ch.Count + ' best-known people of the century with dates. Bright bars: lifespans; pale bars: reigns or years of activity. <a href="/people/">Draw your own chart &rarr;</a>')) + "</section>`n") }
  foreach ($rr in @($BREG) + @('')) {
    $grp = @($lst | Where-Object { $(if ($rr) { $_.r -eq $rr } else { -not $_.r }) }); if (-not $grp.Count) { continue }
    [void]$sb.Append('<section class="ref-group"><h2>' + $(if ($rr -and $PREGS -contains $rr) { '<a href="/people/' + (PRegSlug $rr) + '">' + (Hx $rr) + '</a>' } elseif ($rr) { Hx $rr } else { 'Other people of the century' }) + ' <span class="n">' + $grp.Count + '</span></h2><ul class="enc-seealso">' + (($grp | Select-Object -First 24 | ForEach-Object { YrTile $_.e $_.e.dates }) -join '') + '</ul>')
    if ($grp.Count -gt 24) { [void]$sb.Append('<details class="cen-all"><summary>All ' + $grp.Count + '</summary><ul class="ref-cent-list cen-states">' + (($grp | Select-Object -Skip 24 | ForEach-Object { '<li><a href="/encyclopedia/' + $_.e.slug + '">' + (Hx $_.e.name) + ' <span>' + (Hx $_.e.dates) + '</span></a></li>' }) -join '') + '</ul></details>') }
    [void]$sb.Append("</section>`n")
  }
  $pv = if ($pi3 -gt 0) { $PCENTS[$pi3 - 1] } else { $null }; $nx = if ($pi3 -lt $PCENTS.Count - 1) { $PCENTS[$pi3 + 1] } else { $null }
  [void]$sb.Append('<nav class="ref-prevnext" aria-label="Neighbouring centuries">' + $(if ($pv) { '<a class="prev" rel="prev" href="/people/' + (CenturySlug $pv) + '"><span class="lbl">&larr; Earlier century</span><span class="nm">' + (Hx (CentTitle $pv)) + '</span></a>' } else { '' }) +
    $(if ($nx) { '<a class="next" rel="next" href="/people/' + (CenturySlug $nx) + '"><span class="lbl">Later century &rarr;</span><span class="nm">' + (Hx (CentTitle $nx)) + '</span></a>' } else { '' }) + "</nav>`n")
  [void]$sb.Append('<p class="enc-article-foot"><a class="enc-random-link" href="/people/">All people &rarr;</a> <a class="enc-random-link" href="/centuries/' + $slug + '">The ' + (Hx $c) + ' &rarr;</a></p>' + "`n")
  [void]$sb.Append((CiteBox "People of the $ct" ($SITE + $path) 'The Epoch Institute Encyclopedia') + "`n</div>`n</main>`n")
  $title = "People of the $($ct -replace ' century', ' Century'): $($lst.Count.ToString('N0')) Historical Figures — The Epoch Institute"
  $desc = [EpochBuild.W]::Summary("$($lst.Count.ToString('N0')) people of the $c ($(CentDecades $c)) by region, from $(ProseList @($PCINFO[$c].top)) to the less known, with a chart of who lived when.", 155)
  $ld = $crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js ($SITE + $path)) + ',"isPartOf":{"@type":"WebSite","name":"The Epoch Institute","url":"' + $SITE + '/"}}'
  Emit $path (Page @{ title = $title; desc = $desc; path = $path; type = 'website'; ld = $ld; nav = 'people'; body = $sb.ToString() })
}
# people by region (/people/<region>): the same people by the region of their lives (PersonRegion, with the corrections of
# scripts/entry-regions.tsv, audited against Wikidata's places of birth, death and work: scripts/tools/person-regions-wd.js),
# the best known first, then century by century
$PREGNAME = @{ 'Ancient Near East' = 'the Ancient Near East'; 'Egypt & North Africa' = 'Egypt and North Africa'; 'Sub-Saharan Africa' = 'Sub-Saharan Africa'; 'Europe' = 'Europe'
  'Islamic Caliphates & Middle East' = 'the Islamic Caliphates and the Middle East'; 'Central & East Asia' = 'Central and East Asia'; 'South & Southeast Asia' = 'South and Southeast Asia'; 'Americas' = 'the Americas'; 'Oceania' = 'Oceania' }
function PRegName([string]$r) { if ($PREGNAME.ContainsKey($r)) { $PREGNAME[$r] } else { $r } }
$PCORDER = @{}; for ($i = 0; $i -lt $CENTPAGES.Count; $i++) { $PCORDER[$CENTPAGES[$i]] = $i }
$PRINFO = @{}
$PREGBAR = '<nav class="ref-letters ref-regions" aria-label="Regions">' + (($PREGS | ForEach-Object { '<a href="/people/' + (PRegSlug $_) + '"__CUR_' + (PRegSlug $_) + '__>' + (Hx $_) + '</a>' }) -join '') + '</nav>'
for ($ri3 = 0; $ri3 -lt $PREGS.Count; $ri3++) {
  $rg = $PREGS[$ri3]; $rslug = PRegSlug $rg; $path = '/people/' + $rslug; $rname = PRegName $rg
  $lst = @($PPL | Where-Object { $_.r -eq $rg -and $_.c -and $PCORDER.ContainsKey($_.c) } | Sort-Object @{ e = { $_.sc }; Descending = $true }, @{ e = { $_.e.i } })
  $cs = @($lst | ForEach-Object { $_.c } | Select-Object -Unique | Sort-Object { $PCORDER[$_] })
  $PRINFO[$rg] = @{ n = $lst.Count; top = @($lst | Select-Object -First 3 | ForEach-Object { $_.e.name }); pic = @($lst | Where-Object { $_.e.img } | Select-Object -First 1) }
  $crumb = Crumbs @(@('Home', '/'), @('People', '/people/'), @($rg, $null))
  $sb = New-Object Text.StringBuilder(120000)
  [void]$sb.Append('<main id="main" class="pp-page ref-page">' + "`n<div class=`"pp-wrap`">`n" + $crumb[0] + "`n")
  $cap = $rname.Substring(0, 1).ToUpperInvariant() + $rname.Substring(1)
  [void]$sb.Append('<header class="ref-head cen-head"><p class="cty-kicker">People · ' + (Hx $rg) + '</p><h1 class="research-title">People of ' + (Hx $rname) + '</h1><p class="ref-lede">' + $lst.Count.ToString('N0') + ' people of the encyclopedia whose lives belong to ' + (Hx $rname) + ', from the ' + (Hx $cs[0]) + ' to the ' + (Hx $cs[-1]) + ': ' + (Hx (ProseList @($PRINFO[$rg].top))) + ' first among them, then century by century.</p></header>' + "`n")
  [void]$sb.Append(($PREGBAR -replace ('__CUR_' + [regex]::Escape($rslug) + '__'), ' aria-current="page"' -replace '__CUR_[a-z0-9-]+__', '') + "`n")
  [void]$sb.Append('<section><h2 class="ref-sec-title">The best known</h2><ul class="enc-seealso">' + (($lst | Where-Object { $_.e.img } | Select-Object -First 12 | ForEach-Object { YrTile $_.e $_.e.dates }) -join '') + "</ul></section>`n")
  foreach ($c in $cs) {
    $grp = @($lst | Where-Object { $_.c -eq $c })
    [void]$sb.Append('<section class="ref-group"><h2>' + $(if ($PBYC.ContainsKey($c) -and $PCENTS -contains $c) { '<a href="/people/' + (CenturySlug $c) + '">' + (Hx (CentTitle $c)) + '</a>' } else { Hx (CentTitle $c) }) + ' <span class="n">' + $grp.Count + '</span></h2><ul class="enc-seealso">' + (($grp | Select-Object -First 12 | ForEach-Object { YrTile $_.e $_.e.dates }) -join '') + '</ul>')
    if ($grp.Count -gt 12) { [void]$sb.Append('<details class="cen-all"><summary>All ' + $grp.Count + '</summary><ul class="ref-cent-list cen-states">' + (($grp | Select-Object -Skip 12 | ForEach-Object { '<li><a href="/encyclopedia/' + $_.e.slug + '">' + (Hx $_.e.name) + ' <span>' + (Hx $_.e.dates) + '</span></a></li>' }) -join '') + '</ul></details>') }
    [void]$sb.Append("</section>`n")
  }
  [void]$sb.Append('<p class="cty-note">How a person is placed: by the region of the state, empire, religion and language profiles that name them (else of the state histories, cultures or movements), checked against the places of their birth, death and work, with the cases where the two disagree decided one by one.</p>' + "`n")
  $pv = if ($ri3 -gt 0) { $PREGS[$ri3 - 1] } else { $null }; $nx = if ($ri3 -lt $PREGS.Count - 1) { $PREGS[$ri3 + 1] } else { $null }
  [void]$sb.Append('<nav class="ref-prevnext" aria-label="Other regions">' + $(if ($pv) { '<a class="prev" rel="prev" href="/people/' + (PRegSlug $pv) + '"><span class="lbl">&larr; Previous region</span><span class="nm">' + (Hx $pv) + '</span></a>' } else { '' }) +
    $(if ($nx) { '<a class="next" rel="next" href="/people/' + (PRegSlug $nx) + '"><span class="lbl">Next region &rarr;</span><span class="nm">' + (Hx $nx) + '</span></a>' } else { '' }) + "</nav>`n")
  [void]$sb.Append('<p class="enc-article-foot"><a class="enc-random-link" href="/people/">All people &rarr;</a></p>' + "`n")
  [void]$sb.Append((CiteBox "People of $rname" ($SITE + $path) 'The Epoch Institute Encyclopedia') + "`n</div>`n</main>`n")
  $title = "People of $rname in History: $($lst.Count.ToString('N0')) Figures — The Epoch Institute"; if ($title.Length -gt 92) { $title = $title.Replace(" in History:", ":") }
  $desc = [EpochBuild.W]::Summary("$($lst.Count.ToString('N0')) people of $rname in history, from $(ProseList @($PRINFO[$rg].top)) to the less known, century by century from the $($cs[0]) to the $($cs[-1]).", 155)
  $ld = $crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js ($SITE + $path)) + ',"isPartOf":{"@type":"WebSite","name":"The Epoch Institute","url":"' + $SITE + '/"}}'
  Emit $path (Page @{ title = $title; desc = $desc; path = $path; type = 'website'; ld = $ld; nav = 'people'; body = $sb.ToString() })
}
# people-data.js: everyone with years, for the chart on /people/ (pictures are /images/encyclopedia/<slug>.jpg)
$pd = New-Object Text.StringBuilder(1200000); $nPd = 0
[void]$pd.Append("// Generated by scripts/build-pages.ps1 for /people/. Do not edit.`n// rows: [slug, name, dates, first year, last year, kind (0 lifespan, 1 reign, 2 active, 3 died, 4 born, 5 century), region (PEOPLE_REGIONS, -1 none), picture, weight]`n")
[void]$pd.Append('var PEOPLE_REGIONS = [' + (($BREG | ForEach-Object { Js $_ }) -join ',') + "];`nvar PEOPLE = [`n")
foreach ($pp in $PPL) {
  if (-not $pp.sp) { continue }
  if ($nPd) { [void]$pd.Append(",`n") }
  [void]$pd.Append('[' + (Js $pp.e.slug) + ',' + (Js $pp.e.name) + ',' + (Js $pp.e.dates) + ',' + $pp.sp[0] + ',' + $pp.sp[1] + ',' + $pp.k + ',' + $(if ($pp.r) { $BREGIX[$pp.r] } else { -1 }) + ',' + $(if ($pp.e.img) { 1 } else { 0 }) + ',' + $pp.sc + ']'); $nPd++
}
[void]$pd.Append("`n];`n"); $pdText = $pd.ToString(); $PEOPLEV = [EpochBuild.W]::Sha1($pdText).Substring(0, 10)
if ([EpochBuild.W]::WriteIfChanged("$Repo\people-data.js", $pdText)) { $NWRITE++ }
# index: the chart tool (people-data.js), then the centuries
$crumb = Crumbs @(@('Home', '/'), @('People', $null))
$sb = New-Object Text.StringBuilder(40000)
[void]$sb.Append('<main id="main" class="pp-page ref-page">' + "`n<div class=`"pp-wrap`">`n" + $crumb[0] + "`n")
[void]$sb.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">People in History</h1><p class="ref-lede">' + $PPL.Count.ToString('N0') + ' people of the encyclopedia: rulers and rebels, thinkers and believers, artists, scientists and explorers. Draw a chart of who lived when for any age and region, or browse them century by century.</p></header>' + "`n")
$opts = ($PCENTS | ForEach-Object { $r0 = CentRange $_; '<option value="' + (CenturySlug $_) + '" data-a="' + $r0[0] + '" data-b="' + $r0[1] + '">' + (Hx (CentTitle $_)) + '</option>' }) -join ''
[void]$sb.Append('<section aria-labelledby="pp-tool-t"><h2 class="ref-sec-title" id="pp-tool-t">Who lived when</h2><form class="srch-row pp-form" id="pp-form"><label>Region <select id="pp-r"><option value="-1">All regions</option>' + (($BREG | ForEach-Object { '<option value="' + $BREGIX[$_] + '">' + (Hx $_) + '</option>' }) -join '') + '</select></label><label>From <select id="pp-from">' + $opts + '</select></label><label>To <select id="pp-to">' + $opts + '</select></label><label class="srch-check"><input type="checkbox" id="pp-pic"> With a picture</label></form>' +
  '<p class="pp-status" id="pp-status" aria-live="polite">The chart needs JavaScript; the centuries below list everyone.</p><div id="pp-out"></div></section>' + "`n")
[void]$sb.Append('<section><h2 class="ref-sec-title">By region</h2><ul class="cen-cards">' + (($PREGS | ForEach-Object { $ii = $PRINFO[$_]; '<li><a href="/people/' + (PRegSlug $_) + '"><span class="cen-c-t">' + (Hx $_) + '</span><span class="cen-c-n">' + $ii.n.ToString('N0') + ' people</span><span class="cen-c-p">' + (Hx ($ii.top -join ' · ')) + '</span></a></li>' }) -join '') + "</ul></section>`n")
[void]$sb.Append('<section><h2 class="ref-sec-title">By century</h2><ul class="cen-cards">' + (($PCENTS | ForEach-Object { $ii = $PCINFO[$_]; '<li><a href="/people/' + (CenturySlug $_) + '"><span class="cen-c-t">' + (Hx (CentTitle $_)) + '</span><span class="cen-c-d">' + (Hx (CentDecades $_)) + '</span><span class="cen-c-n">' + $ii.n.ToString('N0') + ' people</span><span class="cen-c-p">' + (Hx ($ii.top -join ' · ')) + '</span></a></li>' }) -join '') + "</ul></section>`n")
[void]$sb.Append("<script src=`"/people-data.js?v=$PEOPLEV`" defer></script>`n<script src=`"/people.js?v=2`" defer></script>`n</div>`n</main>`n")
$title = 'People in History: ' + $PPL.Count.ToString('N0') + ' Rulers, Thinkers and Explorers — The Epoch Institute'
$desc = [EpochBuild.W]::Summary("$($PPL.Count.ToString('N0')) people of world history, from rulers and rebels to thinkers, artists and explorers: a chart of who lived when, and every century's people by region.", 155)
Emit '/people/' (Page @{ title = $title; desc = $desc; path = '/people/'; type = 'website'; ld = ($crumb[1] + ',{"@type":"CollectionPage","name":' + (Js $title) + ',"description":' + (Js $desc) + ',"url":' + (Js "$SITE/people/") + '}'); nav = 'people'; body = $sb.ToString() })
Say ("people pages: {0} centuries, {1:N0} people, people-data.js {2:N0} KB" -f $PCENTS.Count, $PPL.Count, ($pdText.Length / 1KB))

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Atlas: maps/atlas-data.js (states), maps/basemap.js (outlines for the atlas page), maps/world.svg (picture for small maps)
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
$KINDS = @('crown', 'coronet', 'tower', 'dome', 'columns', 'ship', 'tribal', 'yurt', 'mitre', 'shield')
$KINDLBL = @('Kingdoms and empires', 'Principalities and duchies', 'Cities and leagues', 'Sultanates and emirates', 'Republics and confederations', 'Colonies and protectorates', 'Chiefdoms and tribal states', 'Nomadic states', 'Religious states', 'Other states')
$rgKeys = @($REGIONS.Keys | Where-Object { $REGIONS[$_].Count }); $rgIx = @{}; for ($i = 0; $i -lt $rgKeys.Count; $i++) { $rgIx[$rgKeys[$i]] = $i }
$sbA = New-Object Text.StringBuilder(600000); $nA = 0; $minS = 0
[void]$sbA.Append("// Generated by scripts/build-pages.ps1 for /atlas. Do not edit.`n// rows: [id, name, start, end (null: still exists), x, y (tenths of a map unit), flags (1 profile, 2 approximate place), kind, region, lng, lat (degrees, for the globe), profile url, present-day countries of an approximate place (country-page slugs, | between)]`n")
[void]$sbA.Append('var ATLAS = {w:10000,h:' + (Fx $MAPH) + ',year:' + $YEAR + ',kinds:[' + (($KINDLBL | ForEach-Object { Js $_ }) -join ',') + '],regions:[' + (($rgKeys | ForEach-Object { Js (RegionLabel $_) }) -join ',') + "],`nrows:[`n")
$rowsA = New-Object System.Collections.Generic.List[string]
foreach ($n in ($POL['nodes'] | Sort-Object @{ e = { if ($null -eq $_['s']) { 1e9 } else { [double]$_['s'] } } })) {
  $id = [string]$n['id']; $q = $STATEXY[$id]; if (-not $q -or $null -eq $n['s']) { continue }
  $sY = [int][Math]::Round([double]$n['s']); if ($sY -lt $minS) { $minS = $sY }
  $flags = $(if ($n['p']) { 1 } else { 0 }) + $(if ($q[2]) { 2 } else { 0 })
  $ll = [EpochGeo.G]::Inv([double]$q[0], [double]$q[1])   # back to degrees, so the globe keeps the spiral spread of approximate places
  $rowsA.Add('[' + (Js $id) + ',' + (Js ([string]$n['n'])) + ',' + $sY + ',' + $(if ($null -eq $n['e']) { 'null' } else { [int][Math]::Round([double]$n['e']) }) + ',' + (Fx $q[0]) + ',' + (Fx $q[1]) + ',' + $flags + ',' + [array]::IndexOf($KINDS, (EmblemKind $n)) + ',' +
    $(if ($rgIx.ContainsKey([string]$n['rg'])) { $rgIx[[string]$n['rg']] } else { -1 }) + ',' + (Fd $ll[0]) + ',' + (Fd $ll[1]) + $(
      # an approximate place sits in its country only, so "What was here?" lists it by country, not by distance
      $acs = if ($q[2]) { @(@($n['mo']) | Where-Object { $_ -and $CPAGE.ContainsKey([string]$_) } | ForEach-Object { $CPAGE[[string]$_] }) -join '|' } else { '' }
      if ($acs) { ',' + $(if ($n['p']) { Js ([string]$n['p']) } else { 'null' }) + ',' + (Js $acs) } elseif ($n['p']) { ',' + (Js ([string]$n['p'])) } else { '' }) + ']')
  $nA++
}
[void]$sbA.Append(($rowsA -join ",`n") + "`n],`n")
$minS = [Math]::Max($minS, -3500)   # the slider starts when several states exist (Eridu alone goes back to 5400 BCE)
$PRESETS = @(@('World', -180, 84, 180, -58), @('Europe', -12, 62, 42, 34), @('Mediterranean', -10, 47, 42, 28), @('Middle East', 25, 43, 65, 12), @('Africa', -20, 37, 55, -36), @('South Asia', 60, 37, 98, 5), @('East Asia', 95, 55, 146, 15), @('Southeast Asia', 92, 28, 135, -11), @('Central Asia', 45, 56, 100, 34), @('The Americas', -130, 55, -34, -56), @('Oceania', 110, -5, 180, -48))
$presetJs = ($PRESETS | ForEach-Object { $xs = @(); $ys = @(); foreach ($lng in @(([double]$_[1]), (([double]$_[1] + [double]$_[3]) / 2), ([double]$_[3]))) { foreach ($lat in @(([double]$_[2]), (([double]$_[2] + [double]$_[4]) / 2), ([double]$_[4]))) { $pp = [EpochGeo.G]::P($lng, $lat); $xs += $pp[0]; $ys += $pp[1] } }
  $x0 = ($xs | Measure-Object -Minimum).Minimum; $x1 = ($xs | Measure-Object -Maximum).Maximum; $y0 = ($ys | Measure-Object -Minimum).Minimum; $y1 = ($ys | Measure-Object -Maximum).Maximum
  '[' + (Js $_[0]) + ',' + (Fx $x0) + ',' + (Fx $y0) + ',' + (Fx ($x1 - $x0)) + ',' + (Fx ($y1 - $y0)) + ']' }) -join ','
#  the same presets and country views for the globe: centre in degrees + the span of the box, in degrees
$presetLL = ($PRESETS | ForEach-Object {
  $cl = if ($_[0] -eq 'World') { @(10, 15) } else { @((([double]$_[1] + [double]$_[3]) / 2), (([double]$_[2] + [double]$_[4]) / 2)) }
  $span = [Math]::Max([Math]::Abs([double]$_[3] - [double]$_[1]), [Math]::Abs([double]$_[2] - [double]$_[4]))
  '[' + (Fd $cl[0]) + ',' + (Fd $cl[1]) + ',' + (Fd $span) + ']' }) -join ','
$ctyLL = ($CINFO.Keys | Sort-Object | Where-Object { $CINFO[$_].view } | ForEach-Object { $v = $CINFO[$_].view
  $c = [EpochGeo.G]::Inv(([double]$v[0] + [double]$v[2] / 2), ([double]$v[1] + [double]$v[3] / 2))
  (Js $CINFO[$_].slug) + ':[' + (Fd $c[0]) + ',' + (Fd $c[1]) + ',' + (Fd ([Math]::Max([double]$v[2], [double]$v[3] * 2) * 0.36)) + ']' }) -join ','
[void]$sbA.Append('presets:[' + $presetJs + "],`npresetsLL:[" + $presetLL + "],`ncountries:{" + (($CINFO.Keys | Sort-Object | Where-Object { $CINFO[$_].view } | ForEach-Object { $v = $CINFO[$_].view; (Js $CINFO[$_].slug) + ':[' + (Js $_) + ',' + (Fx $v[0]) + ',' + (Fx $v[1]) + ',' + (Fx $v[2]) + ',' + (Fx $v[3]) + ']' }) -join ',') + "},`ncountriesLL:{" + $ctyLL + "},`nfirst:" + $minS + "};`n")
$atlasData = $sbA.ToString(); $ATLASV = [EpochBuild.W]::Sha1($atlasData).Substring(0, 10)
if ([EpochBuild.W]::WriteIfChanged("$Repo\maps\atlas-data.js", $atlasData)) { $NWRITE++ }
$landPath = [EpochGeo.G]::PathData($RINGS, $BOXES, 0.12, 0, $null, 10); $grat = [EpochGeo.G]::Graticule(30, -58, 90, 0, 10); $edge = [EpochGeo.G]::Outline(-58, 90, 0, 10)
$baseJs = "// Generated by scripts/build-pages.ps1: present-day outlines (Natural Earth, public domain) in the Equal Earth projection, for /atlas.`nvar ATLAS_BASE = {land:`"$landPath`",grat:`"$grat`",edge:`"$edge`"};`n"
$BASEV = [EpochBuild.W]::Sha1($baseJs).Substring(0, 10)
# maps/basemap.js (the flat atlas's outlines) is no longer written: no page loads it since 27 Nov 2026
# the globe's land: the same rings in lng/lat (hundredths of a degree), drawn client-side with d3's orthographic
# projection; each ring carries its country's atlas slug so an arrival can light up just that country's border
$NESLUG = @{}   # Natural Earth country name -> country-page slug
foreach ($ck in $CINFO.Keys) { $ct2 = $CTRY[[string]$ck]; if ($ct2 -and $CINFO[$ck].slug) { $NESLUG[[string]$ct2['n']] = [string]$CINFO[$ck].slug } }
$grSb = New-Object Text.StringBuilder; $gcSb = New-Object Text.StringBuilder; $nGR = 0
foreach ($c in $LAND['countries']) {
  $slug2 = $NESLUG[[string]$c['n']]; if (-not $slug2) { $slug2 = '' }
  foreach ($d in $CRING[[string]$c['n']][0]) {
    $ringJs = [EpochGeo.G]::GlobeRing($d, 0.1); if (-not $ringJs) { continue }
    if ($nGR) { [void]$grSb.Append(",`n"); [void]$gcSb.Append(',') }
    [void]$grSb.Append($ringJs); [void]$gcSb.Append((Js $slug2)); $nGR++
  }
}
$globeJs = "// Generated by scripts/build-pages.ps1: present-day outlines (Natural Earth, public domain) in lng/lat`n// hundredths of a degree, flat [lng,lat,...] rings, for the atlas globe; cty[i] is ring i's country-page slug.`nvar ATLAS_GLOBE={rings:[" + $grSb.ToString() + "],`ncty:[" + $gcSb.ToString() + "]};`n"
$GLOBEV = [EpochBuild.W]::Sha1($globeJs).Substring(0, 10)
if ([EpochBuild.W]::WriteIfChanged("$Repo\maps\globe-land.js", $globeJs)) { $NWRITE++ }
$world = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10000 ' + (Fx $MAPH) + '" width="1000" height="' + [Math]::Round($MAPH) + '">' +
  '<path d="' + [EpochGeo.G]::Outline(-58, 90, 0, 10) + '" fill="#9a8552" fill-opacity=".06"/>' +
  '<path d="' + [EpochGeo.G]::Graticule(30, -58, 90, 0, 10) + '" fill="none" stroke="#9a8552" stroke-opacity=".22" stroke-width="2.5"/>' +
  '<path d="' + [EpochGeo.G]::PathData($RINGS, $BOXES, 0.22, 0, $null, 10) + '" fill="#b39a5a" fill-opacity=".2" stroke="#b39a5a" stroke-opacity=".6" stroke-width="2.6" stroke-linejoin="round"/></svg>' + "`n"
if ([EpochBuild.W]::WriteIfChanged("$Repo\maps\world.svg", $world)) { $NWRITE++ }
foreach ($f in @('atlas', 'games', 'timeline')) { $t = [IO.File]::ReadAllText("$Repo\$f", $U8); $t2 = [regex]::Replace([regex]::Replace([regex]::Replace($t, 'maps/atlas-data\.js\?v=[0-9a-f]*', "maps/atlas-data.js?v=$ATLASV"), 'maps/basemap\.js\?v=[0-9a-f]*', "maps/basemap.js?v=$BASEV"), 'maps/globe-land\.js\?v=[0-9a-f]*', "maps/globe-land.js?v=$GLOBEV"); if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\$f", $t2)) { $NWRITE++ } }
Say ("atlas: {0} states, atlas-data.js {1:N0} KB, basemap.js {2:N0} KB, globe-land.js {3:N0} KB, world.svg {4:N0} KB" -f $nA, ($atlasData.Length / 1KB), ($baseJs.Length / 1KB), ($globeJs.Length / 1KB), ($world.Length / 1KB))

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Faith maps (faith-map.js: the religion profiles' #faith-map and /faiths), from scripts/faiths.tsv: where each religion
# was the main faith (level 2) or held communities (level 1), century by century, its routes of spread, its marks (origin,
# holy places, the last places of a faith that ended), a caption per century and the works relied on. Written to
# data/faiths/<slug>.json in tenths of the map plane, as the other maps, each place followed by its longitude and
# latitude for the globe: {name, span, areas [x, y, r, from, to, level, name, note, lng, lat], routes [year, x1, y1, x2,
# y2, label, lng1, lat1, lng2, lat2], marks [kind, year, x, y, name, text, lng, lat], notes [[year, text]], src}; radii
# are given in kilometres (about 40 km to a plane unit). FAITHS_V and GLOBE_V (globe-land.js) go into faith-map.js.
# Stops on a religion without a profile, a year outside its span (a century's grace), a level other than 1 or 2, or a
# place off the map.
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
$FAITH = [ordered]@{}
foreach ($m in [regex]::Matches([IO.File]::ReadAllText("$Repo\shared-data.js", $U8), '\{"name": ("(?:[^"\\]|\\.)*"), "region": "[^"]*", "kind": "religion", "start": (-?\d+), "end": (null|-?\d+)')) {
  $fnm = $JSS.Deserialize($m.Groups[1].Value, [string])
  $FAITH[[EpochBuild.W]::ToSlug($fnm)] = @{ name = $fnm; s = [int]$m.Groups[2].Value; e = $(if ($m.Groups[3].Value -eq 'null') { $null } else { [int]$m.Groups[3].Value }) }
}
$fmBad = New-Object Collections.Generic.List[string]; $fmOut = [ordered]@{}; $fmCur = $null; $fmLn = 0
function FmPlace([string]$s, [string]$where) {
  $p = $s -split ','; if ($p.Count -ne 2) { $fmBad.Add("$where`: place '$s'"); return $null }
  $la = 0.0; $lo = 0.0
  if (-not [double]::TryParse($p[0].Trim(), [Globalization.NumberStyles]::Float, $INV, [ref]$la) -or -not [double]::TryParse($p[1].Trim(), [Globalization.NumberStyles]::Float, $INV, [ref]$lo) -or [Math]::Abs($la) -gt 84 -or $la -lt -57 -or [Math]::Abs($lo) -gt 180) { $fmBad.Add("$where`: place '$s'"); return $null }
  $xy = [EpochGeo.G]::P($lo, $la); return @((Fx $xy[0]), (Fx $xy[1]), ([Math]::Round($lo, 2)).ToString($INV), ([Math]::Round($la, 2)).ToString($INV))
}
function FmYear([string]$s, [string]$where, $f, [switch]$Open) {
  if (-not $s.Trim()) { if ($Open) { return 'null' }; $fmBad.Add("$where`: a year is missing"); return '0' }
  $y = 0; if (-not [int]::TryParse($s.Trim(), [ref]$y)) { $fmBad.Add("$where`: year '$s'"); return '0' }
  $end = if ($null -eq $f.e) { 2025 } else { $f.e + 100 }
  if ($y -lt $f.s - 100 -or $y -gt $end) { $fmBad.Add("$where`: year $y outside $($f.name) ($($f.s) to $(if ($null -eq $f.e) { 'today' } else { $f.e }))") }
  return [string]$y
}
foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\faiths.tsv", $U8)) {
  $fmLn++; if (-not $l.Trim() -or $l.StartsWith('#')) { continue }
  $c = $l.Split("`t"); $where = "faiths.tsv:$fmLn"
  if ($c[0].StartsWith('@')) {
    $fsl = $c[0].Substring(1)
    if (-not $FAITH.Contains($fsl)) { $fmBad.Add("$where`: no religion profile '$fsl'"); $fmCur = $null; continue }
    $fmCur = @{ f = $FAITH[$fsl]; areas = New-Object Collections.Generic.List[string]; routes = New-Object Collections.Generic.List[string]; marks = New-Object Collections.Generic.List[string]; notes = New-Object Collections.Generic.List[string]; src = New-Object Collections.Generic.List[string] }
    $fmOut[$fsl] = $fmCur; continue
  }
  if (-not $fmCur) { continue }
  $ff = $fmCur.f
  switch ($c[0]) {
    'area' {   # area name lat,lng km from to level note
      $xy = FmPlace $c[2] $where; $km = 0; [void][int]::TryParse($c[3], [ref]$km); $lv = $c[6].Trim()
      if ($km -lt 20 -or $km -gt 3000) { $fmBad.Add("$where`: radius '$($c[3])'") }
      if ($lv -ne '1' -and $lv -ne '2') { $fmBad.Add("$where`: level '$lv'") }
      $fr = FmYear $c[4] $where $ff; $to = FmYear $c[5] $where $ff -Open
      if ($to -ne 'null' -and [int]$to -le [int]$fr) { $fmBad.Add("$where`: ends before it begins") }
      if ($xy) { $fmCur.areas.Add('[' + $xy[0] + ',' + $xy[1] + ',' + [Math]::Round($km / 4.0075) + ',' + $fr + ',' + $to + ',' + $lv + ',' + (Js $c[1]) + ',' + (Js $(if ($c.Count -gt 7) { $c[7] } else { '' })) + ',' + $xy[2] + ',' + $xy[3] + ']') }
    }
    'route' {   # route year lat,lng > lat,lng label
      $ends = $c[2] -split '>'; $a = FmPlace $ends[0] $where; $b = $(if ($ends.Count -eq 2) { FmPlace $ends[1] $where } else { $fmBad.Add("$where`: route '$($c[2])'"); $null })
      $yr = FmYear $c[1] $where $ff
      if ($a -and $b) { $fmCur.routes.Add('[' + $yr + ',' + $a[0] + ',' + $a[1] + ',' + $b[0] + ',' + $b[1] + ',' + (Js $c[3]) + ',' + $a[2] + ',' + $a[3] + ',' + $b[2] + ',' + $b[3] + ']') }
    }
    'mark' {   # mark origin|place|last year name lat,lng text
      if ($c[1] -notin 'origin', 'place', 'last') { $fmBad.Add("$where`: mark kind '$($c[1])'") }
      $xy = FmPlace $c[4] $where; $yr = FmYear $c[2] $where $ff
      if ($xy) { $fmCur.marks.Add('[' + (Js $c[1]) + ',' + $yr + ',' + $xy[0] + ',' + $xy[1] + ',' + (Js $c[3]) + ',' + (Js $(if ($c.Count -gt 5) { $c[5] } else { '' })) + ',' + $xy[2] + ',' + $xy[3] + ']') }
    }
    'note' { $fmCur.notes.Add('[' + (FmYear $c[1] $where $ff) + ',' + (Js $c[2]) + ']') }
    'src' { $fmCur.src.Add((Js $c[1])) }
    default { $fmBad.Add("$where`: unknown line '$($c[0])'") }
  }
}
if ($fmBad.Count) { throw ('scripts/faiths.tsv: ' + ($fmBad -join '; ')) }
$fmAll = New-Object Text.StringBuilder
foreach ($fsl in $fmOut.Keys) {
  $o = $fmOut[$fsl]
  $js = '{"slug":' + (Js $fsl) + ',"name":' + (Js $o.f.name) + ',"span":[' + $o.f.s + ',' + $(if ($null -eq $o.f.e) { 'null' } else { $o.f.e }) + ']' +
    ',"areas":[' + ($o.areas -join ',') + '],"routes":[' + ($o.routes -join ',') + '],"marks":[' + ($o.marks -join ',') + '],"notes":[' + ($o.notes -join ',') + '],"src":[' + ($o.src -join ',') + ']}'
  [void]$fmAll.Append($js)
  if ([EpochBuild.W]::WriteIfChanged("$Repo\data\faiths\$fsl.json", $js)) { $NWRITE++ }
}
$FAITHSV = [EpochBuild.W]::Sha1($fmAll.ToString()).Substring(0, 10)
$t = [IO.File]::ReadAllText("$Repo\faith-map.js", $U8); $t2 = [regex]::Replace($t, "var FAITHS_V = '[0-9a-f]*', GLOBE_V = '[0-9a-f]*';", "var FAITHS_V = '$FAITHSV', GLOBE_V = '$GLOBEV';"); if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\faith-map.js", $t2)) { $NWRITE++ }
Say ("faith maps: {0} of {1} religions, {2} areas" -f $fmOut.Count, $FAITH.Count, (($fmOut.Values | ForEach-Object { $_.areas.Count } | Measure-Object -Sum).Sum))

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Inventions and discoveries, written (the nodes were read before the entry pages): data/inventions.json for
# inventions.js ({cats [[key, label]], n [[slug, label, cat, year, circa, date, place, [[civ, url, emblem]],
# [[person, url]], [[place, date]], [built-on indices], contested, picture, entry name, first sentence, source]]}, in
# date order), its ?v= into /inventions (INV_SRC), the page's lede and its list of every node by category (the tree's
# text for readers without JavaScript and for search engines), and scripts/invention-links.js (INVENTION_LINKS
# {profile: [[slug, label, date]]}: generator.html puts "Inventions and discoveries credited here" on those profiles).
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
if ($INVN.Count) {
  $invOrd = @($INVN.Values | Sort-Object @{ e = { $_.y } }, @{ e = { $_.label } }); $invIx = @{}; for ($invK = 0; $invK -lt $invOrd.Count; $invK++) { $invIx[$invOrd[$invK].slug] = $invK }
  $invRows = foreach ($invNo in $invOrd) {
    $invE = $invNo.e
    $civJ = ($invNo.civ | ForEach-Object { '[' + (Js $_.n) + ',' + (Js $_.u) + ',' + (Js $(if ($_.p) { if ($LOGO.ContainsKey($_.n)) { '/logos/thumbs/' + [Uri]::EscapeDataString($_.n) + '.png' } else { '' } } elseif ($BY[$_.s].img) { ThumbOf $BY[$_.s].img } else { '' })) + ']' }) -join ','
    '[' + (Js $invNo.slug) + ',' + (Js $invNo.label) + ',' + (Js $invNo.cat) + ',' + $invNo.y + ',' + $(if ($invNo.circa) { 1 } else { 0 }) + ',' + (Js $invNo.date) + ',' + (Js $invNo.place) + ',[' + $civJ + '],[' +
      (($invNo.ppl | ForEach-Object { '[' + (Js $_.n) + ',' + (Js $_.u) + ']' }) -join ',') + '],[' + (($invNo.also | ForEach-Object { '[' + (Js $_[0]) + ',' + (Js $_[1]) + ']' }) -join ',') + '],[' +
      (($invNo.built | Sort-Object { $INVN[$_].y } | ForEach-Object { $invIx[$_] }) -join ',') + '],' + (Js $invNo.contested) + ',' + (Js $(if ($invE.img) { ThumbOf $invE.img } else { '' })) + ',' + (Js $invE.name) + ',' +
      (Js $(if ($invE.desc) { [EpochBuild.W]::FirstSentence($invE.desc, 240) } else { '' })) + ',' + (Js $invNo.src) + ']'
  }
  $invJs = '{"cats":[' + (($INVCATS.Keys | ForEach-Object { '[' + (Js $_) + ',' + (Js $INVCATS[$_]) + ']' }) -join ',') + '],"n":[' + "`n" + ($invRows -join ",`n") + "`n]}`n"
  if ([EpochBuild.W]::WriteIfChanged("$Repo\data\inventions.json", $invJs)) { $NWRITE++ }
  $INVV = [EpochBuild.W]::Sha1($invJs).Substring(0, 10)
  $t = [IO.File]::ReadAllText("$Repo\inventions", $U8); $t2 = [regex]::Replace($t, "var INV_SRC = '/data/inventions\.json\?v=[^']*';", "var INV_SRC = '/data/inventions.json?v=$INVV';"); if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\inventions", $t2)) { $NWRITE++ }
  SetBlock "$Repo\inventions" 'inv-lede' ('From stone tools to the World Wide Web: when and where each of ' + $INVN.Count + ' inventions and discoveries first appeared, who is credited, and what each one led to.')
  SetBlock "$Repo\inventions" 'inv-list' (($INVCATS.Keys | ForEach-Object { $invCk = $_; $invNs = @($invOrd | Where-Object { $_.cat -eq $invCk }); if ($invNs.Count) {
    '<h3 class="inv-cat">' + (Hx $INVCATS[$invCk]) + '</h3><ul class="inv-list">' + (($invNs | ForEach-Object { '<li><a href="/encyclopedia/' + $_.slug + '">' + (Hx $_.label) + '</a> <span>' + (Hx $_.date) + $(if ($_.place) { ' · ' + (Hx $_.place) } else { '' }) + '</span></li>' }) -join '') + '</ul>' } }) -join "`n")
  # the profiles credited, for generator.html
  $invLk = [ordered]@{}
  foreach ($invNo in $invOrd) { foreach ($invCv in $invNo.civ) { if (-not $invCv.p) { continue }; if (-not $invLk.Contains($invCv.n)) { $invLk[$invCv.n] = New-Object Collections.Generic.List[string] }; $invLk[$invCv.n].Add('[' + (Js $invNo.slug) + ',' + (Js $invNo.label) + ',' + (Js $invNo.date) + ']') } }
  $invLkJs = "// scripts/invention-links.js - written by scripts/build-pages.ps1. Do not edit. Read by generator.html: each profile's inventions and discoveries.`nvar INVENTION_LINKS = {`n" + (($invLk.Keys | ForEach-Object { (Js $_) + ':[' + ($invLk[$_] -join ',') + ']' }) -join ",`n") + "`n};`n"
  if ([EpochBuild.W]::WriteIfChanged("$Repo\scripts\invention-links.js", $invLkJs)) { $NWRITE++ }
  Say ("inventions: {0} on the tree, {1} links, {2} profiles credited; data/inventions.json {3:N0} KB" -f $INVN.Count, (($INVN.Values | ForEach-Object { $_.built.Count } | Measure-Object -Sum).Sum), $invLk.Count, ($invJs.Length / 1KB))
}

# ══════════════════════════════════════════════════════════════════
# ══════════════════════════════════════════════════════════════════
# Quotations: /encyclopedia/quotations (Nov 2026), the speakers of data/quotes.json by age, each linking the "In their
# words" section of the speaker's entry
# ══════════════════════════════════════════════════════════════════
Say 'quotations'
$qbAges = [ordered]@{ 'The ancient world' = New-Object Collections.Generic.List[object]; 'The medieval world' = New-Object Collections.Generic.List[object]; 'The early modern world' = New-Object Collections.Generic.List[object]; 'The modern world' = New-Object Collections.Generic.List[object] }
$qbTotal = 0
foreach ($qbK in @($QBY.Keys | Sort-Object)) {
  $qbYr = if ($EAT.ContainsKey($qbK)) { $EAT[$qbK] } else { -99999 }   # no date: only the undated ancients of quotes-words.json (the Buddha, Moses)
  $qbA = if ($qbYr -lt 500) { 'The ancient world' } elseif ($qbYr -lt 1500) { 'The medieval world' } elseif ($qbYr -lt 1800) { 'The early modern world' } else { 'The modern world' }
  $qbAges[$qbA].Add([pscustomobject]@{ e = $BY[$qbK]; n = $QBY[$qbK].Count; y = $qbYr }); $qbTotal += $QBY[$qbK].Count
}
$crumb = Crumbs @(@('Home', '/'), @('Encyclopedia', '/encyclopedia/'), @('Quotations', $null))
$sb = New-Object Text.StringBuilder(120000)
[void]$sb.Append('<main id="main" class="enc-page ref-page">' + "`n<div class=`"enc-wrap`">`n" + $crumb[0] + "`n")
[void]$sb.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Quotations</h1><p class="ref-lede">' + $qbTotal.ToString('N0', $INV) + ' quotations from ' + $QBY.Count + ' people of history, each in words taken from a named edition, with its work, its translator and its source. Choose a speaker to read them.</p></header>' + "`n")
foreach ($qbA in $qbAges.Keys) {
  $qbG = @($qbAges[$qbA] | Sort-Object @{ e = { $_.y } }, @{ e = { $_.e.name } }); if (-not $qbG.Count) { continue }
  [void]$sb.Append('<section class="ref-group" id="' + ([EpochBuild.W]::ToSlug($qbA)) + '"><h2>' + (Hx $qbA) + ' <span class="n">' + $qbG.Count + '</span></h2><ul class="enc-seealso">')
  foreach ($qbO in $qbG) { [void]$sb.Append('<li><a href="/encyclopedia/' + $qbO.e.slug + '#in-their-words">' + $(if ($qbO.e.img) { '<img src="' + (ThumbOf $qbO.e.img) + '" alt="" loading="lazy" width="44" height="44">' } else { (PhSpan $qbO.e) }) + '<span><span class="nm">' + (Hx $qbO.e.name) + '</span><span class="tp">' + (Hx ($(if ($qbO.e.dates) { $qbO.e.dates + ' · ' } else { '' }) + $qbO.n + $(if ($qbO.n -eq 1) { ' quotation' } else { ' quotations' }))) + '</span></span></a></li>') }
  [void]$sb.Append("</ul></section>`n")
}
[void]$sb.Append('<p class="ref-note">The words are never typed from memory: each quotation is imported from a public-domain text or translation, named under it. Where the words reach us through another writer (a historian&#8217;s account, a character in a dialogue), the note says so. The same quotations are the pool of the daily games <a href="/games#said">Who Said It?</a> and <a href="/games#cipher">Quote Cipher</a>.</p>' + "`n</div>`n</main>`n")
$title = "Quotations: " + $qbTotal.ToString('N0', $INV) + " Lines from History, with Their Sources — The Epoch Institute"
$desc = [EpochBuild.W]::Summary("$($qbTotal.ToString('N0', $INV)) quotations from $($QBY.Count) people of history, from the ancient world to the twentieth century, each from a named public-domain edition with its work, translator and source.", 155)
$ld = $crumb[1] + ',{"@type":"CollectionPage","name":"Quotations","url":' + (Js "$SITE/encyclopedia/quotations") + ',"description":' + (Js $desc) + '}'
Emit '/encyclopedia/quotations' (Page @{ title = $title; desc = $desc; path = '/encyclopedia/quotations'; type = 'website'; ld = $ld; nav = 'encyclopedia'; body = $sb.ToString() })
Say "quotations: $qbTotal by $($QBY.Count) people"

# Ruling houses: /encyclopedia/dynasties (Nov 2026), every house of scripts/entry-houses.tsv (its people from Wikidata's
# P53) by the region most of its people belong to (PersonRegion), oldest first, each with its own picture, else its best-known member's
# ══════════════════════════════════════════════════════════════════
Say 'ruling houses'
$hsByReg = [ordered]@{}; foreach ($rr in $BREG) { $hsByReg[$rr] = New-Object Collections.Generic.List[object] }; $hsByReg['Other'] = New-Object Collections.Generic.List[object]
foreach ($hsK in @($HOUSE.Keys | Sort-Object)) {
  $hsM = $HOUSE[$hsK]; $hsC = @{}; foreach ($m in $hsM) { $rr = PersonRegion $BY[$m]; if ($rr) { $hsC[$rr] = 1 + [int]$hsC[$rr] } }
  $hsR = if ($hsC.Count) { @($hsC.GetEnumerator() | Sort-Object @{ e = { $_.Value }; Descending = $true }, @{ e = { $BREGIX[$_.Key] } })[0].Key } else { 'Other' }
  $hsLo = ($hsM | ForEach-Object { $EYRS[$_][0] } | Measure-Object -Minimum).Minimum; $hsHi = ($hsM | ForEach-Object { $EYRS[$_][1] } | Measure-Object -Maximum).Maximum
  $hsTop = @($hsM | Where-Object { $BY[$_].img } | Sort-Object @{ e = { $ESCORE[$_] }; Descending = $true } | Select-Object -First 1)
  $hsByReg[$hsR].Add([pscustomobject]@{ e = $BY[$hsK]; n = $hsM.Count; lo = $hsLo; hi = $hsHi; pic = $(if ($BY[$hsK].img) { $BY[$hsK] } elseif ($hsTop.Count) { $BY[$hsTop[0]] } else { $null }) })
}
$crumb = Crumbs @(@('Home', '/'), @('Encyclopedia', '/encyclopedia/'), @('Ruling houses', $null))
$sb = New-Object Text.StringBuilder(80000); $hsN = $HOUSE.Count; $hsP = ($HOUSE.Values | ForEach-Object { $_.Count } | Measure-Object -Sum).Sum
[void]$sb.Append('<main id="main" class="enc-page ref-page">' + "`n<div class=`"enc-wrap`">`n" + $crumb[0] + "`n")
[void]$sb.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Ruling Houses and Dynasties</h1><p class="ref-lede">' + $hsN + ' dynasties, royal houses and great families, and the ' + $hsP.ToString('N0') + ' people of the encyclopedia who belonged to them, region by region. Each house&#8217;s page draws its members on one scale of years.</p></header>' + "`n")
[void]$sb.Append('<nav class="ref-letters hs-regions" aria-label="Regions">' + (($hsByReg.Keys | Where-Object { $hsByReg[$_].Count } | ForEach-Object { '<a href="#' + (PRegSlug $_) + '">' + (Hx $_) + '</a>' }) -join '') + "</nav>`n")
foreach ($rr in $hsByReg.Keys) {
  $hsG = @($hsByReg[$rr] | Sort-Object @{ e = { $_.lo } }); if (-not $hsG.Count) { continue }
  [void]$sb.Append('<section class="ref-group" id="' + (PRegSlug $rr) + '"><h2>' + (Hx $rr) + ' <span class="n">' + $hsG.Count + '</span></h2><ul class="enc-seealso">')
  foreach ($hsO in $hsG) { [void]$sb.Append('<li><a href="/encyclopedia/' + $hsO.e.slug + '">' + $(if ($hsO.pic) { '<img src="' + (ThumbOf $hsO.pic.img) + '" alt="" loading="lazy" width="44" height="44">' } else { (PhSpan $hsO.e) }) + '<span><span class="nm">' + (Hx $hsO.e.name) + '</span><span class="tp">' + (Hx ((ScaleLbl $hsO.lo) + ' – ' + (ScaleLbl $hsO.hi) + ' · ' + $hsO.n + ' people')) + '</span></span></a></li>') }
  [void]$sb.Append("</ul></section>`n")
}
[void]$sb.Append('<p class="ref-note">A house&#8217;s people are those whose Wikidata record names it as their family. Its years run from the earliest member&#8217;s first recorded year to the latest member&#8217;s last. Houses with fewer than three dated people in the encyclopedia are not listed.</p>' + "`n</div>`n</main>`n")
$hsAll = @($hsByReg.Values | ForEach-Object { $_ } | Sort-Object @{ e = { $_.n }; Descending = $true })
$title = "Ruling Houses and Dynasties: $hsN Families of History — The Epoch Institute"
$desc = [EpochBuild.W]::Summary("$hsN dynasties and royal houses, from the $($hsAll[0].e.name) and the $($hsAll[1].e.name) to the $($hsAll[2].e.name), each with its members in the encyclopedia on one scale of years.", 155)
$ld = $crumb[1] + ',{"@type":"CollectionPage","name":"Ruling Houses and Dynasties","url":' + (Js "$SITE/encyclopedia/dynasties") + ',"description":' + (Js $desc) + '}'
Emit '/encyclopedia/dynasties' (Page @{ title = $title; desc = $desc; path = '/encyclopedia/dynasties'; type = 'website'; ld = $ld; nav = 'dynasties'; body = $sb.ToString() })
Say "ruling houses: $hsN, $hsP people"

# ══════════════════════════════════════════════════════════════════
# Wars: /encyclopedia/wars (14 Nov 2026, the growth plan's V6), every entry tagged war with years, by region
# (PersonRegion: the hand-set region, else that of most profiles and state histories that name it), oldest first, with
# the count of its battles, sieges and treaties in the encyclopedia ($KIDS) and its own picture, else its best-known
# battle's. War and battle entries link it in their meta line. Script-level names start with warh.
# ══════════════════════════════════════════════════════════════════
Say 'wars'
# a war no profile or state history places takes the region of most of the entries its own description links and of
# its battles (the first build left 224 of 571 under "Across regions": the Second Messenian War, the Bishops' Wars).
# The descriptions are linked only in full builds, so a -SkipEntries build keeps the page as it is.
if ($SkipEntries -and (Test-Path "$Repo\encyclopedia\wars")) {
  $WROTE[(Join-Path $Repo 'encyclopedia\wars').ToLowerInvariant()] = 1; $SMNEW['/encyclopedia/wars'] = if ($SM.ContainsKey('/encyclopedia/wars')) { $SM['/encyclopedia/wars'] } else { @('', $TODAY) }
  Say 'wars: kept (-SkipEntries)'
} else {
$warhByReg = [ordered]@{}; foreach ($rr in $BREG) { $warhByReg[$rr] = New-Object Collections.Generic.List[object] }; $warhByReg['Across regions'] = New-Object Collections.Generic.List[object]
$warhN = 0; $warhKids = 0
foreach ($e in $ENT) {
  if (-not ($e.tags -contains 'war') -or -not $EYRS.ContainsKey($e.slug) -or -not $EYRS[$e.slug]) { continue }
  $warhR = PersonRegion $e
  if (-not $warhR) {
    $warhC = @{}; $warhSeen = @{}
    $warhNear = New-Object Collections.Generic.List[object]
    if ($KIDS.ContainsKey($e.slug)) { foreach ($warhKid in $KIDS[$e.slug]) { $warhNear.Add($warhKid) } }
    if ($DESCH.ContainsKey($e.slug)) { foreach ($m in [regex]::Matches($DESCH[$e.slug], 'href="/encyclopedia/([a-z0-9-]+)"')) { $warhL = $m.Groups[1].Value; if ($BY.ContainsKey($warhL)) { $warhNear.Add($BY[$warhL]) } } }
    foreach ($warhE in $warhNear) { if ($warhE.slug -eq $e.slug -or $warhSeen.ContainsKey($warhE.slug)) { continue }; $warhSeen[$warhE.slug] = 1; $rr = PersonRegion $warhE; if ($rr) { $warhC[$rr] = 1 + [int]$warhC[$rr] } }
    $warhBest = @($warhC.GetEnumerator() | Sort-Object @{ e = { $_.Value }; Descending = $true }, @{ e = { $BREGIX[$_.Key] } })
    # a clear lead only: two regions level (a war between them) stays across regions
    if ($warhBest.Count -and ($warhBest.Count -eq 1 -or $warhBest[0].Value -gt $warhBest[1].Value)) { $warhR = $warhBest[0].Key } else { $warhR = 'Across regions' }
  }
  $warhK = if ($KIDS.ContainsKey($e.slug)) { $KIDS[$e.slug].Count } else { 0 }
  $warhTop = if ($warhK) { @($KIDS[$e.slug] | Where-Object { $_.img } | Sort-Object @{ e = { $ESCORE[$_.slug] }; Descending = $true } | Select-Object -First 1) } else { @() }
  $warhByReg[$warhR].Add([pscustomobject]@{ e = $e; n = $warhK; lo = $EYRS[$e.slug][0]; pic = $(if ($e.img) { $e } elseif ($warhTop.Count) { $warhTop[0] } else { $null }) })
  $warhN++; $warhKids += $warhK
}
$crumb = Crumbs @(@('Home', '/'), @('Encyclopedia', '/encyclopedia/'), @('Wars', $null))
$sb = New-Object Text.StringBuilder(160000)
[void]$sb.Append('<main id="main" class="enc-page ref-page">' + "`n<div class=`"enc-wrap`">`n" + $crumb[0] + "`n")
[void]$sb.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Wars and Their Battles</h1><p class="ref-lede">' + $warhN + ' wars of history, region by region and oldest first, with the ' + $warhKids.ToString('N0', $INV) + ' battles, sieges and treaties of the encyclopedia that belong to them. A war&#8217;s page lists its battles in order.</p></header>' + "`n")
[void]$sb.Append('<nav class="ref-letters hs-regions" aria-label="Regions">' + (($warhByReg.Keys | Where-Object { $warhByReg[$_].Count } | ForEach-Object { '<a href="#' + (PRegSlug $_) + '">' + (Hx $_) + '</a>' }) -join '') + "</nav>`n")
foreach ($rr in $warhByReg.Keys) {
  $warhG = @($warhByReg[$rr] | Sort-Object @{ e = { $_.lo } }, @{ e = { $_.e.name } }); if (-not $warhG.Count) { continue }
  [void]$sb.Append('<section class="ref-group" id="' + (PRegSlug $rr) + '"><h2>' + (Hx $rr) + ' <span class="n">' + $warhG.Count + '</span></h2><ul class="enc-seealso">')
  foreach ($warhO in $warhG) { [void]$sb.Append('<li><a href="/encyclopedia/' + $warhO.e.slug + '">' + $(if ($warhO.pic) { '<img src="' + (ThumbOf $warhO.pic.img) + '" alt="" loading="lazy" width="44" height="44">' } else { (PhSpan $warhO.e) }) + '<span><span class="nm">' + (Hx $warhO.e.name) + '</span><span class="tp">' + (Hx ($warhO.e.dates + $(if ($warhO.n -eq 1) { ' · 1 battle or treaty' } elseif ($warhO.n) { ' · ' + $warhO.n + ' battles and treaties' } else { '' }))) + '</span></span></a></li>') }
  [void]$sb.Append("</ul></section>`n")
}
[void]$sb.Append('<p class="ref-note">A war is listed under the region of most of the states and profiles whose histories name it, else of most of the people, places and battles its own entry names, and under &#8220;Across regions&#8221; where none stands out. Wars without years in the encyclopedia are not listed. Every conflict, with revolts, crises and treaties, is also listed <a href="/encyclopedia/conflicts/' + (CenturySlug $CENTORDER[0]) + '">century by century</a>.</p>' + "`n</div>`n</main>`n")
$warhAll = @($warhByReg.Values | ForEach-Object { $_ } | Sort-Object @{ e = { $_.n }; Descending = $true })
$title = "Wars of History: $warhN Wars with Their Battles and Treaties"
$desc = [EpochBuild.W]::Summary("$warhN wars by region, oldest first, from the $($warhAll[0].e.name) and the $($warhAll[1].e.name) to the $($warhAll[2].e.name), each with its battles and treaties.", 155)
$ld = $crumb[1] + ',{"@type":"CollectionPage","name":"Wars and Their Battles","url":' + (Js "$SITE/encyclopedia/wars") + ',"description":' + (Js $desc) + '}'
Emit '/encyclopedia/wars' (Page @{ title = $title; desc = $desc; path = '/encyclopedia/wars'; type = 'website'; ld = $ld; nav = 'encyclopedia'; body = $sb.ToString() })
Say "wars: $warhN, $warhKids battles and treaties, $($warhByReg['Across regions'].Count) across regions"
}

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Flashcards (/flashcards, flashcards.js): decks made from the data, written as data/cards/<deck>.json and listed in the
# page's build:fc-decks block with each file's ?v=. A card is [id, front, back, picture, link, hint]; a deck {id, t
# title, ask (the question on the front), pf (0 the picture on the back, 1 only the picture in front: "who is this?",
# 2 the picture and the front text), cards}. The decks: the glossary (a term, its first sentence), the best-known people
# of each century with a picture, the profiles' capitals (empire-facts.js) and their key events with a firm year
# (empire-glance.js) by region, and the stops of each reading path with the path's reason for each.
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
Say 'flashcards'
New-Item -ItemType Directory -Force "$Repo\data\cards" | Out-Null
$FCD = New-Object Collections.Generic.List[object]
function FcCard([string]$id, [string]$f, [string]$b, [string]$img, [string]$l, [string]$h) { [pscustomobject]@{ id = $id; f = $f; b = $b; img = $img; l = $l; h = $h } }
function FcDeck([string]$id, [string]$g, [string]$t, [string]$s, [string]$d, [string]$ask, [int]$pf, $cards, [string]$img) {   # s: the tile's short label
  $cs = @($cards | Where-Object { $_ }); if ($cs.Count -lt 5) { return }
  $js = '{"id":' + (Js $id) + ',"t":' + (Js $t) + ',"ask":' + (Js $ask) + ',"pf":' + $pf + ',"cards":[' + "`n" + (($cs | ForEach-Object { '[' + (Js $_.id) + ',' + (Js $_.f) + ',' + (Js $_.b) + ',' + (Js $_.img) + ',' + (Js $_.l) + ',' + (Js $_.h) + ']' }) -join ",`n") + "`n]}`n"
  if ([EpochBuild.W]::WriteIfChanged("$Repo\data\cards\$id.json", $js)) { $script:NWRITE++ }
  $pic = @($cs | Where-Object { $_.img }); $first = if ($img) { $img } elseif ($pic.Count) { $pic[0].img } else { '' }
  $script:FCD.Add([pscustomobject]@{ id = $id; g = $g; t = $t; s = $(if ($s) { $s } else { $t }); d = $d; n = $cs.Count; pics = $pic.Count; img = $(if ($first -like '/images/*') { ThumbOf $first } else { $first }); v = [EpochBuild.W]::Sha1($js).Substring(0, 10) })
}
# words: the glossary, the terms the profiles mention most first (not the everyday words the worksheets also leave out)
$fcTerms = @($TERMS | Where-Object { -not $WSSTOP.ContainsKey($_.name) })
FcDeck 'glossary' 'words' 'The glossary' '' ("$($fcTerms.Count) terms of the glossary: offices, institutions, laws and ideas, each with its first sentence.") 'What does it mean?' 0 @(
  $fcTerms | Sort-Object @{ e = { $ESCORE[$_.slug] }; Descending = $true }, @{ e = { $_.name } } | ForEach-Object { FcCard $_.slug $_.name ([EpochBuild.W]::FirstSentence($_.desc, 240)) ([string]$_.img) ('/encyclopedia/' + $_.slug) 'A term' }) $(if ($BY.ContainsKey('code-of-hammurabi')) { [string]$BY['code-of-hammurabi'].img } else { '' })
# faces: each century's 40 best-known people with a picture that shows them (PicFace); centuries with fewer than twelve share a deck
function FcPeople($cs, $lst) {
  $lbl = if ($cs.Count -eq 1) { $cs[0] } else { (($cs[0] -replace ' century', '') -replace ' BCE', '') + ' to ' + $cs[-1] }   # "26th to 14th century BCE"
  if ($cs.Count -gt 1 -and ($cs[0] -match 'BCE') -ne ($cs[-1] -match 'BCE')) { $lbl = $cs[0] + ' to the ' + $cs[-1] }
  $top = @($lst | Sort-Object @{ e = { $_.sc }; Descending = $true }, @{ e = { $_.e.i } } | Select-Object -First 40)
  FcDeck ('people-' + (CenturySlug $cs[0]) + $(if ($cs.Count -gt 1) { '-to-' + (CenturySlug $cs[-1]) } else { '' })) 'people' ('People of the ' + $lbl) ($lbl.Substring(0, 1).ToUpperInvariant() + $lbl.Substring(1)) ("The best-known people of the $lbl with a picture: who is who?") 'Who is this?' 1 @(
    $top | ForEach-Object { FcCard $_.e.slug $_.e.name ([EpochBuild.W]::FirstSentence($_.e.desc, 200)) ([string]$_.e.img) ('/encyclopedia/' + $_.e.slug) ([string]$_.e.dates + $(if ($_.r) { ' · ' + $_.r } else { '' })) }) ''
}
$fcBufC = New-Object Collections.Generic.List[string]; $fcBuf = New-Object Collections.Generic.List[object]
foreach ($c in $PCENTS) {
  $lst = @($PBYC[$c] | Where-Object { PicFace $_.e -Strict })
  if ($lst.Count -lt 12) { $fcBufC.Add($c); foreach ($x in $lst) { $fcBuf.Add($x) }; continue }
  if ($fcBufC.Count) { FcPeople $fcBufC.ToArray() $fcBuf.ToArray(); $fcBufC.Clear(); $fcBuf.Clear() }
  FcPeople @($c) $lst
}
if ($fcBufC.Count) { FcPeople $fcBufC.ToArray() $fcBuf.ToArray() }
# capitals and key events, by the region of the profile, oldest first
$FCCAP = @{}; foreach ($m in [regex]::Matches([IO.File]::ReadAllText("$Repo\empire-facts.js", $U8), '(?m)^  "([^"]+)": \{capital:"((?:[^"\\]|\\.)*)"')) { $FCCAP[$m.Groups[1].Value] = [regex]::Unescape($m.Groups[2].Value) }
function FcSpan($em) { if ($em['span']) { return [string]$em['span'] }; $sp = if ($em['points']) { @([double]$em['points'][0][0], [double]$em['points'][-1][0]) } else { @([double]$em['start'], $(if ($null -eq $em['end']) { 2025 } else { [double]$em['end'] })) }; (YearLabel ([int]$sp[0])) + '–' + $(if ($null -eq $em['end'] -and $sp[1] -ge 2025) { 'present' } else { YearLabel ([int]$sp[1]) }) }
foreach ($rr in $BREG) {
  $ems = @($EMPS | Where-Object { [string]$_['region'] -eq $rr } | Sort-Object @{ e = { if ($_['points']) { [double]$_['points'][0][0] } else { [double]$_['start'] } } }, @{ e = { [string]$_['name'] } })
  $rs = [EpochBuild.W]::ToSlug($rr)
  FcDeck ('capitals-' + $rs) 'capitals' ('Capitals: ' + $rr) $rr ("The capitals of the profiled states and empires of $rr, from their key facts.") 'What was its capital?' 2 @(
    $ems | Where-Object { -not $_['kind'] -and $FCCAP[[string]$_['name']] } | ForEach-Object { $nm = [string]$_['name']; FcCard ([EpochBuild.W]::ToSlug($nm)) $nm $FCCAP[$nm] $(if ($LOGO.ContainsKey($nm)) { '/logos/thumbs/' + [Uri]::EscapeDataString($nm) + '.png' } else { '' }) (ProfUrl $nm) (FcSpan $_) }) ''
  $evc = New-Object Collections.Generic.List[object]
  foreach ($em in $ems) {
    $nm = [string]$em['name']; if (-not $GLANCE.Contains($nm)) { continue }; $k = 0
    foreach ($gev in @($GLANCE[$nm]['ev'])) { $k++; $yv = [EpochBuild.W]::Firm([string]$gev[0], $false); if ($yv -eq $MINV) { continue }; $evc.Add((FcCard ([EpochBuild.W]::ToSlug($nm) + '-' + $k) ([string]$gev[1]) (YearLabel $yv) '' (ProfUrl $nm) $nm)) }
  }
  $evImg = @($ems | Where-Object { $LOGO.ContainsKey([string]$_['name']) } | Select-Object -First 1)
  FcDeck ('events-' + $rs) 'events' ('Key events: ' + $rr) $rr ("The dated key events of the profiles of ${rr}: in which year?") 'In which year?' 0 $evc $(if ($evImg.Count) { '/logos/thumbs/' + [Uri]::EscapeDataString([string]$evImg[0]['name']) + '.png' } else { '' })
}
# paths: each stop and the path's reason for it
foreach ($p in $RP) {
  FcDeck ('path-' + [string]$p['slug']) 'paths' ([string]$p['title']) '' ([string]$p['tagline']) 'Why is it on the path?' 2 @(
    @($p['steps']) | ForEach-Object { FcCard ([string]$_['href'] -replace '^/(encyclopedia|empire|religion|language|culture|movement|government|ideology|work|life|city|battle|fiction|myths|state)/', '') ([string]$_['name']) ([string]$_['why']) ([string]$_['img']) ([string]$_['href']) ([string]$_['meta']) }) ''
}
# inventions: each category of the inventions tree, when and where each one first appeared and who is credited
foreach ($invCk in $INVCATS.Keys) {
  $invNs = @($INVN.Values | Where-Object { $_.cat -eq $invCk } | Sort-Object @{ e = { $_.y } }, @{ e = { $_.label } })
  FcDeck ('inventions-' + $invCk) 'inventions' ('Inventions: ' + $INVCATS[$invCk]) $INVCATS[$invCk] ("The inventions and discoveries of the tree in $($INVCATS[$invCk].ToLowerInvariant()): when and where each first appeared, and who is credited.") 'When and where did it first appear?' 2 @(
    $invNs | ForEach-Object { $invCr = @(@($_.ppl | ForEach-Object { $_.n }) + @($_.civ | ForEach-Object { $_.n })) -join ', '
      FcCard $_.slug $_.label ($_.date + $(if ($_.place) { ' · ' + $_.place } else { '' }) + $(if ($invCr) { '. Credited to ' + $invCr + '.' } else { '' })) ([string]$_.e.img) ('/encyclopedia/' + $_.slug) $(if ($_.e.name -ne $_.label) { $_.e.name } else { '' }) }) ''
}
$FCG = [ordered]@{ words = @('Words of history', 'The terms historians use, one card each.'); people = @('Faces of the past', 'A portrait on the front: who is it?'); capitals = @('Capitals', 'The seats of the profiled states and empires, region by region.'); events = @('Key events', 'The turning points of the profiles: the year on the back.'); paths = @('Reading paths', 'The stops of a path and why each one is on it.'); inventions = @('Inventions and discoveries', 'When and where each first appeared, category by category.') }
$fcb = New-Object Text.StringBuilder
foreach ($g in $FCG.Keys) {
  $ds = @($FCD | Where-Object { $_.g -eq $g }); if (-not $ds.Count) { continue }
  [void]$fcb.Append('<section class="fc-group" aria-labelledby="fc-g-' + $g + '"><h2 class="ref-sec-title" id="fc-g-' + $g + '">' + $FCG[$g][0] + ' <span class="n">' + $ds.Count + $(if ($ds.Count -eq 1) { ' deck' } else { ' decks' }) + '</span></h2><p class="fc-gnote">' + $FCG[$g][1] + '</p><ul class="fc-decks' + $(if ($ds.Count -gt 12) { ' fc-many' } else { '' }) + '">')
  foreach ($dk in $ds) {
    [void]$fcb.Append('<li><a class="fc-deck" href="#' + $dk.id + '" data-deck="' + $dk.id + '" data-title="' + (Hx $dk.t) + '" data-v="' + $dk.v + '" data-n="' + $dk.n + '" data-pics="' + $dk.pics + '">' + $(if ($dk.img) { '<span class="fc-deck-img"><img src="' + (Hx $dk.img) + '" alt="" loading="lazy" width="48" height="48"></span>' } else { '<span class="fc-deck-img fc-deck-mono" aria-hidden="true">' + (Hx $dk.s.Substring(0, 1)) + '</span>' }) +
      '<span class="fc-deck-b"><span class="fc-deck-t">' + (Hx $dk.s) + '</span><span class="fc-deck-n">' + $dk.n + ' cards</span><span class="fc-deck-s"></span></span></a></li>')
  }
  [void]$fcb.Append("</ul></section>`n")
}
SetBlock "$Repo\flashcards" 'fc-decks' $fcb.ToString().TrimEnd()
$FCN = ($FCD | Measure-Object -Property n -Sum).Sum
Say ("flashcards: {0} decks, {1:N0} cards" -f $FCD.Count, $FCN)

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# My timeline (/passport, passport.js): when the reading pages a reader has seen are about. data/spans/<c>.json, one
# file per first character of the page's last address part, {key: [first, (last when it differs,) name]}: entries by
# slug (their dates, [EpochBuild.W]::Span), state pages "s:<id>" (the register's years; a living state to this year; the
# states with a profile go to it), country histories "c:<slug>" (their first state's founding to this year) and
# speeches "p:<slug>" (their year). Profiles, centuries, people by century and years are placed from the page's own
# data. SPANS_V (all the files' hash) is stamped into passport.js.
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
Say 'my timeline: data/spans'
New-Item -ItemType Directory -Force "$Repo\data\spans" | Out-Null
$SPN = [ordered]@{}
function SpanAdd([string]$key, [string]$part, [int]$a, [int]$b, [string]$name) {
  $c = $part.Substring(0, 1); if ($c -notmatch '^[a-z0-9]$') { $c = '_' }
  if (-not $SPN.Contains($c)) { $SPN[$c] = New-Object Text.StringBuilder }
  $sb = $SPN[$c]; [void]$sb.Append($(if ($sb.Length) { ",`n" } else { '' })).Append((Js $key)).Append(':[').Append($a)
  if ($b -ne $a) { [void]$sb.Append(',').Append($b) }
  [void]$sb.Append(',').Append((Js $name)).Append(']')
}
foreach ($e in $ENT) { $sp = $EYRS[$e.slug]; if ($sp) { SpanAdd $e.slug $e.slug ([int]$sp[0]) ([int]$sp[1]) $e.name } }
foreach ($n in $POL['nodes']) { if ($null -eq $n['s'] -or $n['p']) { continue }; SpanAdd ('s:' + $n['id']) ([string]$n['id']) ([int]$n['s']) $(if ($null -eq $n['e']) { $YEAR } else { [int]$n['e'] }) ([string]$n['n']) }
foreach ($m in ($CPAGE.Keys | Sort-Object)) {
  $f0 = $null; foreach ($n in $CSTATES[$m]) { if ($null -ne $n['s'] -and ($null -eq $f0 -or [int]$n['s'] -lt $f0)) { $f0 = [int]$n['s'] } }
  if ($null -ne $f0) { SpanAdd ('c:' + $CPAGE[$m]) $CPAGE[$m] $f0 $YEAR $m }
}
foreach ($spx in $SPS) { SpanAdd ('p:' + $spx['slug']) ([string]$spx['slug']) ([int]$spx['year']) ([int]$spx['year']) ([string]$spx['title']) }
$spAll = New-Object Text.StringBuilder; $spFiles = 0
foreach ($c in ($SPN.Keys | Sort-Object)) {
  $js = "{`n" + $SPN[$c].ToString() + "`n}`n"; [void]$spAll.Append($js)
  if ([EpochBuild.W]::WriteIfChanged("$Repo\data\spans\$c.json", $js)) { $NWRITE++ }
  $spFiles++
}
foreach ($f in (Get-ChildItem "$Repo\data\spans" -Filter '*.json')) { if (-not $SPN.Contains($f.BaseName)) { Remove-Item $f.FullName } }
$SPANSV = [EpochBuild.W]::Sha1($spAll.ToString()).Substring(0, 10)
$t = [IO.File]::ReadAllText("$Repo\passport.js", $U8); $t2 = [regex]::Replace($t, "var SPANS_V = '[0-9a-f]*';", "var SPANS_V = '$SPANSV';"); if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\passport.js", $t2)) { $NWRITE++ }
Say ("my timeline: {0} files, {1:N0} KB" -f $spFiles, [Math]::Round($spAll.Length / 1024))

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Generated blocks in the hand-written index pages, enc-page.js version, stale pages, sitemaps
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════

# ── games-data.js (Which Came First?, Guess the Year, Picture Puzzle, Word Hunt) and the Kids corner (/kids) ──────────
# Pictures: scripts/game-pictures.tsv, chosen by eye (and images/games/<slug>.jpg, 800 px, from fetch-game-images.ps1).
# Cards: [slug, name, kind, first year, last year, dates, picture, big picture, caption, fit for Kids mode, credit, source]
function GameCredit($e) { if (-not $e.cr) { return '' }; ((@([string]$e.cr['artist'], [string]$e.cr['licence']) | Where-Object { $_ }) -join ' · ') }
$GPICS = [ordered]@{}; $GPSETS = New-Object Collections.Generic.List[string]
foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\game-pictures.tsv", $U8)) {
  if ($l -match '^# sets: (.+)$') { foreach ($sn in ($Matches[1] -split '\|')) { $GPSETS.Add($sn.Trim()) }; continue }
  if (-not $l -or $l.StartsWith('#')) { continue }
  $c = $l.Split("`t"); $GPICS[$c[0]] = @($(if ($c.Count -gt 1) { $c[1] } else { '' }), $(if ($c.Count -gt 2 -and $c[2]) { [int]$c[2] } else { 0 }))
}
# a person's first year is the birth (the games say "born …"): scripts/person-dates.tsv gives it where the dates are a
# reign, an accession or a death; "-" there keeps a person whose birth is not known out of the dated games
$GBORN = @{}
foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\person-dates.tsv", $U8)) {
  if (-not $l -or $l.StartsWith('#')) { continue }
  $c = $l.Split("`t"); if ($c.Count -gt 2 -and $c[2]) { $GBORN[$c[0]] = $c[2] }
}
$gCards = New-Object Collections.Generic.List[string]; $gPuz = @{}; $gMiss = New-Object Collections.Generic.List[string]; $gDated = 0; $gBig = 0
foreach ($gs in $GPICS.Keys) {
  if (-not $BY.ContainsKey($gs) -or -not $BY[$gs].img) { $gMiss.Add($gs); continue }
  $e = $BY[$gs]; $gsp = [EpochBuild.W]::Span($e.dates)
  if ($e.type -eq 'person' -and $GBORN.ContainsKey($gs)) {
    if ($GBORN[$gs] -eq '-') { $gsp = $null }
    else { $gb = [int]$GBORN[$gs]; $gsp = @($gb, $(if ($gsp -and $gsp[1] -gt $gb) { $gsp[1] } else { $gb })) }
  }
  $big = if (Test-Path "$Repo\images\games\$gs.jpg") { "/images/games/$gs.jpg" } else { '' }
  if ($gsp) { $gDated++ }; if ($big) { $gBig++ }
  $kind = if ($SING.ContainsKey($e.type)) { $SING[$e.type] } else { $e.type }
  $gCards.Add('[' + (Js $gs) + ',' + (Js $e.name) + ',' + (Js $kind) + ',' + $(if ($gsp) { [string]$gsp[0] + ',' + [string]$gsp[1] } else { 'null,null' }) + ',' + (Js $e.dates) + ',' + (Js $e.img) + ',' + (Js $big) + ',' +
    (Js ([EpochBuild.W]::Summary($e.desc, 170))) + ',' + $(if ($e.conflict) { 0 } else { 1 }) + ',' + (Js (GameCredit $e)) + ',' + (Js $(if ($e.cr) { [string]$e.cr['source'] } else { '' })) + ']')
  $ps = $GPICS[$gs][0]
  if ($ps -and $big) { if (-not $gPuz.ContainsKey($ps)) { $gPuz[$ps] = New-Object Collections.Generic.List[object] }; $gPuz[$ps].Add(@($GPICS[$gs][1], $gs)) }
}
$gPuzJs = (@($GPSETS | Where-Object { $gPuz.ContainsKey($_) } | ForEach-Object { '{"set":' + (Js $_) + ',"items":[' + ((@($gPuz[$_] | Sort-Object { $_[0] } | ForEach-Object { Js $_[1] })) -join ',') + ']}' })) -join ','
# Word Hunt themes: scripts/word-hunt.tsv (@key, title, introduction, picture; then WORD, clue, entry). Hard grids show
# only the clues, so a clue that gives its own word away or names another word of its theme stops the build.
$gWords = New-Object Collections.Generic.List[string]; $wTheme = $null; $wList = $null; $wBad = New-Object Collections.Generic.List[string]
$wClues = New-Object Collections.Generic.List[object]; $wFaults = New-Object Collections.Generic.List[string]
function FlushTheme {
  if ($script:wTheme) { $script:gWords.Add($script:wTheme + ',"words":[' + ($script:wList -join ',') + ']}') }
  foreach ($x in $script:wClues) {
    $f = ClueOwnFault $x[0] $x[1]; if ($f) { $script:wFaults.Add("$($x[0]) $f") }
    foreach ($y in $script:wClues) { if ($y[0] -ne $x[0] -and (ClueNamed $x[2] $y[0])) { $script:wFaults.Add("the clue of $($x[0]) names $($y[0])") } }
  }
  $script:wClues.Clear()
}
foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\word-hunt.tsv", $U8)) {
  if (-not $l -or $l.StartsWith('#')) { continue }
  $c = $l.Split("`t")
  if ($c[0].StartsWith('@')) {
    FlushTheme
    $wp = $c[3]; $wimg = if ($wp -and (Test-Path "$Repo\images\games\$wp.jpg")) { "/images/games/$wp.jpg" } elseif ($wp -and $BY.ContainsKey($wp) -and $BY[$wp].img) { $BY[$wp].img } else { $wBad.Add("picture $wp"); '' }
    $script:wTheme = '{"k":' + (Js $c[0].Substring(1)) + ',"t":' + (Js $c[1]) + ',"intro":' + (Js $c[2]) + ',"img":' + (Js $wimg); $script:wList = New-Object Collections.Generic.List[string]; continue
  }
  if ($c[0] -notmatch '^[A-Z]{3,12}$') { $wBad.Add("word $($c[0])"); continue }
  $wl = if ($c.Count -gt 2 -and $c[2]) { if ($BY.ContainsKey($c[2])) { '/encyclopedia/' + $c[2] } else { $wBad.Add("entry $($c[2])"); '' } } else { '' }
  $script:wList.Add('[' + (Js $c[0]) + ',' + (Js $c[1]) + ',' + (Js $wl) + ']'); $wClues.Add(@($c[0], $c[1], (ClueSet $c[1])))
}
FlushTheme
if ($wFaults.Count) { throw ('scripts/word-hunt.tsv: clues that give an answer away: ' + ($wFaults -join '; ')) }
# Which Came First? "Cultures and ideas" (4 Nov 2026): the profiles of cultures, movements, ideologies, religions and
# languages, each dated by its first year and pictured by the entry chosen by eye for it (scripts/home-pictures.tsv):
# GAME_IDEAS [profile address, name, kind, first year, the date shown, picture, credit, its source, fit for Kids mode]
$gHomePic = @{}; foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\home-pictures.tsv", $U8)) { if (-not $l -or $l.StartsWith('#')) { continue }; $c = $l.Split("`t"); if ($c.Count -ge 2 -and $c[1] -and $c[1] -ne '-') { $gHomePic[$c[0]] = $c[1] } }
$gIdeas = New-Object Collections.Generic.List[string]
$gKindL = @{ culture = 'Culture'; movement = 'Movement'; ideology = 'Ideology'; religion = 'Religion'; language = 'Language'; work = 'Great work' }
foreach ($em in $EMPS) {
  $gk = [string]$em['kind']; if (-not $gKindL.ContainsKey($gk) -or $null -eq $em['start']) { continue }
  $gn = [string]$em['name']; $gpe = if ($gHomePic.ContainsKey($gn) -and $BY.ContainsKey($gHomePic[$gn])) { $BY[$gHomePic[$gn]] } else { $null }; if (-not $gpe -or -not $gpe.img) { continue }
  $gy = [int][Math]::Round([double]$em['start']); $gd = $(if ($em['circa']) { 'c. ' } else { '' }) + (Yr $gy)
  $gIdeas.Add('[' + (Js (ProfUrl $gn)) + ',' + (Js $gn) + ',' + (Js $gKindL[$gk]) + ',' + $gy + ',' + (Js $gd) + ',' + (Js $gpe.img) + ',' + (Js (GameCredit $gpe)) + ',' + (Js $(if ($gpe.cr) { [string]$gpe.cr['source'] } else { '' })) + ',' + $(if ($gk -eq 'ideology') { 0 } else { 1 }) + ']')
}
# Which Came First? "Longer or shorter" (winter round W3, Nov 2026): the states and empires with a profile and an emblem
# that have ended, compared by how long they lasted: GAME_SPANS [profile address, name, first year, last year, emblem].
# The profiles marked hide in home-pictures.tsv stay out, and a state under ten years or still existing.
$gHide = @{}; foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\home-pictures.tsv", $U8)) { if (-not $l -or $l.StartsWith('#')) { continue }; $c = $l.Split("`t"); if ($c.Count -ge 3 -and (($c | Select-Object -Skip 2) -join ' ') -match '\bhide\b') { $gHide[$c[0]] = 1 } }
$gSpans = New-Object Collections.Generic.List[string]
foreach ($em in $POLS) {
  $gn = [string]$em['name']; if ($gHide.ContainsKey($gn) -or -not $LOGO.ContainsKey($gn)) { continue }
  $gs0 = [int][Math]::Round([double]$em['points'][0][0]); $gs1 = [int][Math]::Round([double]$em['points'][-1][0]); if ($gs1 -ge 2025 -or $gs1 - $gs0 -lt 10) { continue }
  $gSpans.Add('[' + (Js (ProfUrl $gn)) + ',' + (Js $gn) + ',' + $gs0 + ',' + $gs1 + ',' + (Js ('/logos/' + [Uri]::EscapeDataString($gn) + '.png')) + ']')
}
Say "games: $($gIdeas.Count) cultures and ideas for Which Came First?, $($gSpans.Count) states for Longer or shorter"
$gameJs = "// games-data.js - built by scripts/build-pages.ps1 from scripts/game-pictures.tsv and scripts/word-hunt.tsv. Do not edit.`n" +
  "var GAME_CARDS = [`n" + ($gCards -join ",`n") + "`n];`nvar GAME_PUZZLES = [" + $gPuzJs + "];`nvar GAME_WORDS = [`n" + ($gWords -join ",`n") + "`n];`n" +
  "var GAME_IDEAS = [`n" + ($gIdeas -join ",`n") + "`n];`nvar GAME_SPANS = [`n" + ($gSpans -join ",`n") + "`n];`n"
[void][EpochBuild.W]::WriteIfChanged("$Repo\games-data.js", $gameJs); $GAMESV = [EpochBuild.W]::Sha1($gameJs).Substring(0, 10)
$t = [IO.File]::ReadAllText("$Repo\games", $U8); $t2 = [regex]::Replace($t, 'games-data\.js\?v=[0-9a-f]*', "games-data.js?v=$GAMESV")
if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\games", $t2)) { $NWRITE++ }
Say ("games: {0} pictures ({1} dated, {2} large), {3} puzzle sets, {4} Word Hunt themes{5}" -f $gCards.Count, $gDated, $gBig, $gPuz.Count, $gWords.Count, $(if ($gMiss.Count -or $wBad.Count) { '; skipped: ' + (($gMiss + $wBad) -join ', ') } else { '' }))
# History Connections: scripts/connections.tsv ("@" starts a puzzle; then four groups: level, name, four tiles "Label=slug",
# or "Label=/empire/..." for a profile or state page) -> connections-data.js, its ?v= stamped into /games. An unknown
# entry or page stops the build: every tile links to what it names.
$czOut = New-Object Collections.Generic.List[string]; $czBad = New-Object Collections.Generic.List[string]; $czCur = $null; $czN = 0
function FlushConn { if ($script:czCur) { if ($script:czCur.Count -ne 4) { $script:czBad.Add("puzzle $($script:czN): $($script:czCur.Count) groups") } else { $script:czOut.Add('{"g":[' + ($script:czCur -join ',') + ']}') } } }
foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\connections.tsv", $U8)) {
  if (-not $l -or $l.StartsWith('#')) { continue }
  if ($l.StartsWith('@')) { FlushConn; $czN++; $czCur = New-Object Collections.Generic.List[string]; continue }
  $c = $l.Split("`t"); if ($c.Count -ne 6) { $czBad.Add("puzzle ${czN}: $l"); continue }
  $tiles = for ($i = 2; $i -lt 6; $i++) {
    $kv = $c[$i] -split '=', 2; $sl = $kv[1]
    if ($sl.StartsWith('/')) { if (-not (Test-Path (Join-Path $Repo ($sl.TrimStart('/') -replace '/', '\')))) { $czBad.Add("puzzle ${czN}: no page $sl") } }
    elseif (-not $BY.ContainsKey($sl)) { $czBad.Add("puzzle ${czN}: unknown entry $sl") }
    '[' + (Js $kv[0]) + ',' + (Js $sl) + ']'
  }
  $czCur.Add('[' + (Js $c[1]) + ',' + [int]$c[0] + ',[' + ($tiles -join ',') + ']]')
}
FlushConn
if ($czBad.Count) { throw ('scripts/connections.tsv: ' + ($czBad -join '; ')) }
$connJs = "// connections-data.js - built by scripts/build-pages.ps1 from scripts/connections.tsv. Do not edit.`n// puzzles: {g: [[group name, level 1-4, [[tile, entry slug or page path] x4]] x4]}`nvar CONN_PUZZLES = [`n" + ($czOut -join ",`n") + "`n];`n"
if ([EpochBuild.W]::WriteIfChanged("$Repo\connections-data.js", $connJs)) { $NWRITE++ }; $CONNV = [EpochBuild.W]::Sha1($connJs).Substring(0, 10)
$t = [IO.File]::ReadAllText("$Repo\games", $U8); $t2 = [regex]::Replace($t, 'connections-data\.js\?v=[0-9a-f]*', "connections-data.js?v=$CONNV"); if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\games", $t2)) { $NWRITE++ }
Say "connections: $($czOut.Count) puzzles"
# The History Crossword (games.js #cross): scripts/crossword-words.tsv (ANSWER, a plain clue, the entry it links to;
# answers A-Z, words split by a space or hyphen) and scripts/crosswords.tsv (the puzzles made by
# scripts/make-crosswords.ps1, only ever appended to) -> crossword-data.js, loaded by games.js when the tab first opens
# (CW_SRC in /games, its ?v= stamped here). CW_DATA = {w: [[answer, clue, entry]], p: [[answer index, 0 across or
# 1 down, row, column, ...] a puzzle]}. An answer without a clue, an unknown entry or an answer twice stops the build,
# and so does a clue that gives its own answer away or names another answer of the same puzzle.
$cwIdx = @{}; $cwRows = New-Object Collections.Generic.List[string]; $cwBad = New-Object Collections.Generic.List[string]; $cwSet = @{}
foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\crossword-words.tsv", $U8)) {
  if (-not $l.Trim() -or $l.StartsWith('#')) { continue }
  $c = $l.Split("`t")
  if ($c.Count -ne 3 -or $c[0] -cnotmatch '^[A-Z]+(?:[ -][A-Z]+)*$') { $cwBad.Add("words: '$l'"); continue }
  if (-not $BY.ContainsKey($c[2])) { $cwBad.Add("words: unknown entry $($c[2]) for $($c[0])"); continue }
  $cwKey = $c[0] -replace '[ -]', ''
  if ($cwIdx.ContainsKey($cwKey)) { $cwBad.Add("words: $cwKey twice"); continue }
  $cwF = ClueOwnFault $c[0] $c[1]; if ($cwF) { $cwBad.Add("words: the clue of $($c[0]) $cwF") }
  $cwSet[$cwKey] = ClueSet $c[1]
  $cwIdx[$cwKey] = $cwRows.Count; $cwRows.Add('[' + (Js $c[0]) + ',' + (Js $c[1]) + ',' + (Js $c[2]) + ']')
}
$cwPz = New-Object Collections.Generic.List[string]
foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\crosswords.tsv", $U8)) {
  if ($l -notmatch '^\d+\t') { continue }
  $cwParts = $l.Split("`t"); $cwNums = New-Object Collections.Generic.List[string]
  foreach ($p in ($cwParts | Select-Object -Skip 1)) {
    $q = $p.Split('|')
    if (-not $cwIdx.ContainsKey($q[3])) { $cwBad.Add("crossword $($cwParts[0]): no clue for $($q[3])"); continue }
    $cwNums.Add([string]$cwIdx[$q[3]] + ',' + $(if ($q[0] -eq 'D') { '1' } else { '0' }) + ',' + $q[1] + ',' + $q[2])
  }
  $cwIn = @($cwParts | Select-Object -Skip 1 | ForEach-Object { $_.Split('|')[3] } | Where-Object { $cwSet.ContainsKey($_) })
  foreach ($cwA in $cwIn) { foreach ($cwO in $cwIn) { if ($cwO -ne $cwA -and (ClueNamed $cwSet[$cwA] $cwO)) { $cwBad.Add("crossword $($cwParts[0]): the clue of $cwA names $cwO") } } }
  $cwPz.Add('[' + ($cwNums -join ',') + ']')
}
if ($cwBad.Count) { throw ('crossword: ' + ($cwBad -join '; ')) }
$cwJs = "// crossword-data.js - built by scripts/build-pages.ps1 from scripts/crossword-words.tsv and scripts/crosswords.tsv.`n// w: [answer, clue, entry]; p: a puzzle a day, [answer, 0 across or 1 down, row, column, ...]. Do not edit.`nvar CW_DATA = {w:[`n" + ($cwRows -join ",`n") + "`n],`np:[`n" + ($cwPz -join ",`n") + "`n]};`n"
if ([EpochBuild.W]::WriteIfChanged("$Repo\crossword-data.js", $cwJs)) { $NWRITE++ }; $CWV = [EpochBuild.W]::Sha1($cwJs).Substring(0, 10)
$t = [IO.File]::ReadAllText("$Repo\games", $U8); $t2 = [regex]::Replace($t, 'crossword-data\.js\?v=[0-9a-f]*', "crossword-data.js?v=$CWV"); if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\games", $t2)) { $NWRITE++ }
Say ("crossword: {0} answers, {1} puzzles, crossword-data.js {2:N0} KB" -f $cwRows.Count, $cwPz.Count, ($cwJs.Length / 1KB))
# Who Said It? (#said): data/quotes.json (scripts/fetch-quotes.ps1 imports each quotation's exact words from a free
# source listed in scripts/quote-sources.tsv; nothing is typed) -> said-data.js, loaded when the tab first opens (SAID_SRC
# in /games, its ?v= stamped here). Five quotations a day in the file's order, repeated after the last. Each has three
# other people to choose from, all with a picture: other speakers of about the same time first, then the best known of
# the speaker's age and region; never one who shares a name with the speaker (the two Plinys). An unknown speaker stops
# the build. SAID = {p: [[slug, name, dates, picture]], q: [[text, speaker, work, credit, url, source, licence, [others], note]]}
if (Test-Path "$Repo\data\quotes.json") {
  $QTS = @($JSS.DeserializeObject([IO.File]::ReadAllText("$Repo\data\quotes.json", $U8)))
  $sdBad = New-Object Collections.Generic.List[string]
  function SdMid([string]$slug) { $sp = $EYRS[$slug]; if ($sp) { ([double]$sp[0] + [double]$sp[1]) / 2 } else { $null } }
  function SdWords([string]$n) { @(([EpochBuild.W]::ToSlug($n)) -split '-' | Where-Object { $_.Length -ge 4 -and $_ -notmatch '^(the|of|and|great|saint|king|queen|emperor|elder|younger)$' }) }
  $sdSpk = @{}; foreach ($q in $QTS) { $sl = [string]$q['speaker']; if (-not $BY.ContainsKey($sl) -or $BY[$sl].type -ne 'person') { $sdBad.Add("speaker $sl") } else { $sdSpk[$sl] = 1 } }
  if ($sdBad.Count) { throw ('data/quotes.json: ' + (($sdBad | Select-Object -Unique) -join ', ')) }
  # the people who can stand beside a speaker: with a picture and years (their middle year and name words worked out once)
  $sdPool = @($PPL | Where-Object { $_.sp -and (PicFace $_.e -Strict) } | ForEach-Object { [pscustomobject]@{ slug = $_.e.slug; mid = ([double]$_.sp[0] + [double]$_.sp[1]) / 2; w = @(SdWords $_.e.name); r = $_.r; sc = [int]$_.sc } })
  $sdP = New-Object Collections.Generic.List[string]; $sdIx = @{}
  function SdPerson([string]$slug) { if (-not $sdIx.ContainsKey($slug)) { $e = $BY[$slug]; $sdIx[$slug] = $sdP.Count; $sdP.Add('[' + (Js $slug) + ',' + (Js $e.name) + ',' + (Js ([string]$e.dates)) + ',' + (Js $(if (PicFace $e) { ThumbOf $e.img } else { '' })) + ']') }; return $sdIx[$slug] }
  # a speaker's eight likeliest companions; each quotation draws three of them by its id, never the writer through whom
  # the words reach us (named in its work or note: Plato for Socrates, Thucydides for Pericles, Voltaire for Peter)
  $sdQ = New-Object Collections.Generic.List[string]; $sdCand = @{}; $sdRx = @{}
  function SdNamed([string]$slug, [string]$text) {
    if (-not $sdRx.ContainsKey($slug)) { $nm = [string]$BY[$slug].name; $last = @($nm -split ' ')[-1]; $alts = @($nm) + @($(if ($last -ne $nm -and $last.Length -ge 5 -and $last -notmatch '^(Great|Elder|Younger|Saint|First|Second|Third|Fourth)$') { $last })); $sdRx[$slug] = New-Object Regex ('\b(?:' + (($alts | ForEach-Object { [regex]::Escape($_) }) -join '|') + ')\b') }
    $sdRx[$slug].IsMatch($text)
  }
  foreach ($q in $QTS) {
    $sl = [string]$q['speaker']; $me = $BY[$sl]
    if (-not $sdCand.ContainsKey($sl)) {
      $mid = SdMid $sl; $myW = SdWords $me.name; $myR = PersonRegion $me
      $win = if ($mid -gt 1500) { 60 } else { 100 }
      $cand = @(foreach ($o in $sdPool) {
        if ($null -eq $mid -or $o.slug -eq $sl) { continue }; $d = [Math]::Abs($o.mid - $mid); if ($d -gt $win) { continue }
        if (@($o.w | Where-Object { $myW -contains $_ }).Count) { continue }
        [pscustomobject]@{ slug = $o.slug; sc = $(if ($sdSpk.ContainsKey($o.slug)) { 1000 } else { 0 }) + $(if ($o.r -and $o.r -eq $myR) { 200 } else { 0 }) + $o.sc - $d / 4 }
      })
      $sdCand[$sl] = @($cand | Sort-Object @{ e = { $_.sc }; Descending = $true }, @{ e = { $_.slug } } | Select-Object -First 8 | ForEach-Object { $_.slug })
    }
    $via = [string]$q['work'] + ' ' + [string]$q['note']
    $others = @(TyShuffle @($sdCand[$sl] | Where-Object { -not (SdNamed $_ $via) }) ('said|' + [string]$q['id']) | Select-Object -First 3)
    if ($others.Count -lt 3) { $sdBad.Add("too few people beside $sl") }
    $sdQ.Add('[' + (Js ([string]$q['text'])) + ',' + (SdPerson $sl) + ',' + (Js ([string]$q['work'])) + ',' + (Js ([string]$q['credit'])) + ',' + (Js ([string]$q['url'])) + ',' + (Js ([string]$q['source'])) + ',' + (Js ([string]$q['licence'])) + ',[' + (($others | ForEach-Object { SdPerson $_ }) -join ',') + '],' + (Js ([string]$q['note'])) + ']')
  }
  if ($sdBad.Count) { throw ('Who Said It?: ' + (($sdBad | Select-Object -Unique) -join ', ')) }
  $sdJs = "// said-data.js - built by scripts/build-pages.ps1 from data/quotes.json (scripts/fetch-quotes.ps1, scripts/quote-sources.tsv). Do not edit.`n// p: [slug, name, dates, picture]; q: [text, speaker, work, credit, url, source, licence, [three others], note]: five a day, in order.`nvar SAID = {p:[`n" + ($sdP -join ",`n") + "`n],`nq:[`n" + ($sdQ -join ",`n") + "`n]};`n"
  if ([EpochBuild.W]::WriteIfChanged("$Repo\said-data.js", $sdJs)) { $NWRITE++ }; $SAIDV = [EpochBuild.W]::Sha1($sdJs).Substring(0, 10)
  $t = [IO.File]::ReadAllText("$Repo\games", $U8); $t2 = [regex]::Replace($t, 'said-data\.js\?v=[0-9a-f]*', "said-data.js?v=$SAIDV"); if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\games", $t2)) { $NWRITE++ }
  Say ("who said it: {0} quotations by {1} people, {2} days before the first comes back" -f $QTS.Count, $sdSpk.Count, [Math]::Floor($QTS.Count / 5))
  # Quote Cipher (Nov 2026): a quotation a day as a letter-substitution puzzle, dealt by scripts/tools/make-cipher.js from the same
  # quotations (scripts/cipher.tsv, append only), which writes cipher-data.js and stamps its ?v= into /games (CIPHER_SRC)
  foreach ($cphL in (& $songExe "$PSScriptRoot\tools\make-cipher.js")) { Say $cphL }
  if ($LASTEXITCODE) { throw 'Quote Cipher: scripts/tools/make-cipher.js failed (above)' }
  # Whose Life? (Nov 2026): a Great Life a day in five clues from its own profile, dealt by scripts/tools/make-whose-life.js
  # (scripts/whose-life.tsv, append only), which writes whose-data.js and stamps its ?v= into /games (WHOSE_SRC)
  foreach ($whoL in (& $songExe "$PSScriptRoot\tools\make-whose-life.js")) { Say $whoL }
  if ($LASTEXITCODE) { throw 'Whose Life?: scripts/tools/make-whose-life.js failed (above)' }
  # Which Battle Is This? (Nov 2026): a battle a day shown as its field with the names taken off, dealt by
  # scripts/tools/make-battle-game.js (scripts/battle-game.tsv, append only) from the fields make-battle-maps.js wrote;
  # it writes battleq-data.js and stamps its ?v= into /games (BATTLEQ_SRC)
  foreach ($bqL in (& $songExe "$PSScriptRoot\tools\make-battle-game.js")) { Say $bqL }
  if ($LASTEXITCODE) { throw 'Which Battle Is This?: scripts/tools/make-battle-game.js failed (above)' }
  # True or False? (Dec 2026): five statements a day from the myths' claims and checked facts, dealt by
  # scripts/tools/make-true-false.js (scripts/true-false.tsv, append only); it writes truth-data.js and stamps TRUTH_SRC
  foreach ($tfL in (& $songExe "$PSScriptRoot\tools\make-true-false.js")) { Say $tfL }
  if ($LASTEXITCODE) { throw 'True or False?: scripts/tools/make-true-false.js failed (above)' }
}
# The Kids corner: scripts/kids-corner.tsv (@theme lines, entry lines with a line for young readers, ! facts)
$kdThemes = New-Object Collections.Generic.List[object]; $kdFacts = New-Object Collections.Generic.List[string]; $kdBad = New-Object Collections.Generic.List[string]; $kdT = $null
foreach ($l in [IO.File]::ReadAllLines("$Repo\scripts\kids-corner.tsv", $U8)) {
  if (-not $l -or $l.StartsWith('#')) { continue }
  $c = $l.Split("`t")
  if ($c[0] -eq '!') {
    $fl = if ($c.Count -gt 2) { $c[2] } else { '' }
    if ($fl -match '^/encyclopedia/(.+)$' -and -not $BY.ContainsKey($Matches[1])) { $kdBad.Add($fl); $fl = '' }
    if ($fl -match '^/empire/(.+)$' -and -not (Test-Path "$Repo\empire\$($Matches[1])")) { $kdBad.Add($fl); $fl = '' }
    $kdFacts.Add('[' + (Js $c[1]) + ',' + (Js $fl) + ']'); continue
  }
  if ($c[0].StartsWith('@')) { $kdT = [pscustomobject]@{ k = $c[0].Substring(1); t = $c[1]; intro = $c[2]; pic = $c[3]; items = New-Object Collections.Generic.List[object] }; $kdThemes.Add($kdT); continue }
  if (-not $BY.ContainsKey($c[0]) -or -not $BY[$c[0]].img) { $kdBad.Add($c[0]); continue }
  $kdT.items.Add(@($BY[$c[0]], $c[1]))
}
$kdNav = New-Object Text.StringBuilder; $kdBody = New-Object Text.StringBuilder
foreach ($th in $kdThemes) {
  $tp = if ($BY.ContainsKey($th.pic)) { $BY[$th.pic].img } else { '' }
  [void]$kdNav.Append('<li><a class="kd-door" href="#t-' + $th.k + '"><span class="kd-door-img"><img src="' + $tp + '" alt="" loading="lazy"></span><span class="kd-door-t">' + (Hx $th.t) + '</span><span class="kd-door-n">' + $th.items.Count + ' to explore</span></a></li>')
  [void]$kdBody.Append('<section class="kd-sec" id="t-' + $th.k + '" aria-labelledby="t-' + $th.k + '-h"><h2 class="kd-h" id="t-' + $th.k + '-h">' + (Hx $th.t) + '</h2><p class="kd-intro">' + (Hx $th.intro) + '</p><ul class="kd-cards">')
  foreach ($it in $th.items) {
    $ie = $it[0]; $isz = ImgSize $ie.img
    [void]$kdBody.Append('<li><a class="kd-card" href="/encyclopedia/' + $ie.slug + '"><span class="kd-card-img"><img src="' + $ie.img + '" alt=""' + $(if ($isz) { ' width="' + $isz[0] + '" height="' + $isz[1] + '"' } else { '' }) + ' loading="lazy"></span><span class="kd-card-b"><span class="kd-card-t">' + (Hx $ie.name) + '</span><span class="kd-card-d">' + (Hx $it[1]) + '</span></span></a></li>')
  }
  [void]$kdBody.Append('</ul><p class="kd-more"><a class="kd-btn" href="/games#words-' + $th.k + '">Play the ' + (Hx ([regex]::Replace([string]$th.t, '^The ', ''))) + ' Word Hunt &rarr;</a></p></section>')   # "Play the The Silk Road Word Hunt" (found 22 Nov 2026)
}
SetBlock "$Repo\kids" 'kids-doors' ('<ul class="kd-doors">' + $kdNav.ToString() + '</ul>')
SetBlock "$Repo\kids" 'kids-themes' $kdBody.ToString()
SetBlock "$Repo\kids" 'kids-facts' ('<script>var KIDS_FACTS = [' + ($kdFacts -join ',') + '];</script>')
Say ("kids corner: {0} themes, {1} pictures, {2} facts{3}" -f $kdThemes.Count, (($kdThemes | ForEach-Object { $_.items.Count } | Measure-Object -Sum).Sum), $kdFacts.Count, $(if ($kdBad.Count) { '; skipped: ' + ($kdBad -join ', ') } else { '' }))
$az = '<ul class="ref-az">' + (($LETTERS | Where-Object { $byLetter[$_].Count } | ForEach-Object { '<li><a href="/encyclopedia/browse/' + $_ + '"><b>' + (LetterLabel $_) + '</b><span>' + $byLetter[$_].Count.ToString('N0') + '</span></a></li>' }) -join '') + '</ul>'
$cents = '<ul class="ref-cent-list">' + (($CENTORDER | ForEach-Object { '<li><a href="/encyclopedia/conflicts/' + (CenturySlug $_) + '">' + (Hx ($_.Substring(0, 1).ToUpperInvariant() + $_.Substring(1))) + ' <span>' + $CENT[$_].Count + '</span></a></li>' }) -join '') + '</ul>'
# Discover: eight pictures a day from the most-mentioned entries (in profiles and state histories), one of each kind
$DKINDS = @('person', 'conflict', 'place', 'work', 'idea', 'polity', 'group', 'event')
$dByKind = @{}; foreach ($dk in $DKINDS) { $dByKind[$dk] = New-Object Collections.Generic.List[object] }
foreach ($e in $ENT) {
  if (-not $e.img) { continue }
  # a picture of the thing itself: no maps or diagrams, and no flags or coats of arms (most states would show one)
  $dsrc = PicSource $e.img; if ((PicIsChart $dsrc) -or $dsrc -match '(?i)(?<![a-z])(flag|flags|coat[_ ]of[_ ]arms|emblem|seal)(?![a-z])') { continue }
  $dk = if ($e.conflict) { 'conflict' } elseif ($e.type -eq 'institution') { 'polity' } else { [string]$e.type }
  if (-not $dByKind.ContainsKey($dk)) { continue }
  $stm = if ($ESM) { $ESM[$e.slug] } else { $null }
  $dByKind[$dk].Add([pscustomobject]@{ e = $e; n = $e.emp.Count * 3 + $(if ($stm) { [int]$stm[0] } else { 0 }) })
}
$dTop = @{}; foreach ($dk in $DKINDS) { $dTop[$dk] = @($dByKind[$dk] | Sort-Object -Property @{ e = { $_.n }; Descending = $true }, @{ e = { $_.e.name } } | Select-Object -First 10) }
$dRows = New-Object Collections.Generic.List[string]; $dTiles = New-Object Collections.Generic.List[string]
for ($di2 = 0; $di2 -lt 10; $di2++) { foreach ($dk in $DKINDS) { if ($di2 -lt $dTop[$dk].Count) { $o = $dTop[$dk][$di2].e; $tl = TypeLine $o; $dRows.Add('[' + (Js $o.slug) + ',' + (Js $o.name) + ',' + (Js ($tl -replace ' · .*$', '')) + ',' + (Js $o.img) + ']'); if ($dTiles.Count -lt 8) { $dTiles.Add('<li><a class="disc-card" href="/encyclopedia/' + $o.slug + '"><span class="disc-img"><img src="' + $o.img + '" alt="" loading="lazy"></span><span class="disc-b"><span class="disc-t">' + (Hx $o.name) + '</span><span class="disc-k">' + (Hx ($tl -replace ' · .*$', '')) + '</span></span></a></li>') } } } }
$discover = '<h2 class="ref-sec-title" id="enc-disc-title">Discover</h2><ul class="enc-disc" id="enc-disc">' + ($dTiles -join '') + '</ul>' +
  '<script>(function () { var D = [' + ($dRows -join ',') + '], d = Math.floor(Date.now() / 864e5), u = document.getElementById("enc-disc"), h = ""; function x(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); } for (var i = 0; i < 8 && D.length; i++) { var r = D[(d * 8 + i) % D.length]; h += "<li><a class=\"disc-card\" href=\"/encyclopedia/" + x(r[0]) + "\"><span class=\"disc-img\"><img src=\"" + x(r[3]) + "\" alt=\"\" loading=\"lazy\"></span><span class=\"disc-b\"><span class=\"disc-t\">" + x(r[1]) + "</span><span class=\"disc-k\">" + x(r[2]) + "</span></span></a></li>"; } u.innerHTML = h; })();</script>'
SetBlock "$Repo\encyclopedia\index" 'browse' ('<section class="ref-browse" id="enc-browse" aria-labelledby="enc-az-title">' + $discover + '<h2 class="ref-sec-title" id="enc-az-title">Browse A&ndash;Z</h2>' + $az +
  '<p class="enc-article-foot"><a class="enc-random-link" href="/encyclopedia/glossary">Glossary: ' + $TERMS.Count + ' historical terms explained &rarr;</a> <a class="enc-random-link" href="/centuries/">History by century &rarr;</a></p>' +
  '<h2 class="ref-sec-title">Conflicts &amp; Resolutions by century</h2>' + $cents + '</section>')
$t = [IO.File]::ReadAllText("$Repo\encyclopedia\index", $U8); $t2 = [regex]::Replace($t, 'index-data\.js\?v=[0-9a-f]*', "index-data.js?v=$IDXV"); if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\encyclopedia\index", $t2)) { $NWRITE++ }
$MWJS_V = [EpochBuild.W]::Sha1([IO.File]::ReadAllText("$Repo\meanwhile.js", $U8)).Substring(0, 8)
$t = [IO.File]::ReadAllText("$Repo\enc-page.js", $U8); $t2 = [regex]::Replace($t, "var IDX_V = '[^']*';", "var IDX_V = '$IDXV';")
$t2 = [regex]::Replace($t2, "var MW_V = '[^']*', MWJS_V = '[^']*';", "var MW_V = '$MW_V', MWJS_V = '$MWJS_V';")
$WT_V = [EpochBuild.W]::Sha1([IO.File]::ReadAllText("$Repo\world-turn.js", $U8)).Substring(0, 8)   # the turning world map and the globe's outlines
$t2 = [regex]::Replace($t2, "var WT_V = '[^']*', WGLOBE_V = '[^']*';", "var WT_V = '$WT_V', WGLOBE_V = '$GLOBEV';"); if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\enc-page.js", $t2)) { $NWRITE++ }
SetBlock "$Repo\state\index" 'regions' ('<section class="ref-browse" aria-labelledby="st-reg-title"><h2 class="ref-sec-title" id="st-reg-title">Browse by region</h2><ul class="ref-cent-list">' + (($REGIONS.Keys | Where-Object { $REGIONS[$_].Count } | ForEach-Object { '<li><a href="/state/browse/' + $_ + '">' + (Hx (RegionLabel $_)) + ' <span>' + $REGIONS[$_].Count + '</span></a></li>' }) -join '') + '</ul></section>')
SetBlock "$Repo\today-in-history\index" 'calendar' ('<section class="day-cal-wrap day-cal-year" aria-labelledby="cal-title"><h2 class="ref-sec-title" id="cal-title">Every day of the year</h2><div class="day-cal-grid">' + ((1..12 | ForEach-Object { MonthCal $_ '' }) -join '') + '</div></section>')
# the Research Hub's section cards and the home page's doors, map, centuries and countries (counts kept current)
function PicOf($slugs) { foreach ($s in $slugs) { if ($BY.ContainsKey($s) -and $BY[$s].img) { return $BY[$s].img } }; Say "  no picture among: $($slugs -join ', ')"; return '' }
$nImg = @($ENT | Where-Object { $_.img }).Count; $nTih = 0; foreach ($k in $DAYS) { $nTih += @($HIST[$k]).Count }
$SECTIONS = [ordered]@{
  profiles     = @{ t = 'Profiles'; s = 'Histories of states and empires, faiths, languages, cultures, movements and ideas.'; h = '/profiles'; k = "$($EMPS.Count) profiles"; d = 'In-depth histories of states and empires, religions, languages, cultures and movements: their origins, great ages and legacies, with key facts and timelines.'; pic = @('colosseum', 'augustus', 'hagia-sophia') }
  encyclopedia = @{ t = 'Encyclopedia'; s = 'People, places, events and ideas, most of them with a picture.'; h = '/encyclopedia/'; k = $NENT.ToString('N0') + ' entries'; d = "People, places, events, institutions and ideas, with $($nImg.ToString('N0')) historical pictures."; pic = @('library-of-alexandria', 'house-of-wisdom', 'encyclopedie') }
  states       = @{ t = 'States'; s = 'Every recorded kingdom, republic and chiefdom, with its lineage.'; h = '/state/'; k = $POL['nodes'].Count.ToString('N0') + ' states'; d = 'Every recorded kingdom, principality, republic and chiefdom, with its lineage and connections.'; pic = @('peace-of-westphalia', 'congress-of-vienna') }
  atlas        = @{ t = 'Atlas'; s = 'Slide through five thousand years and watch states come and go.'; h = '/atlas'; k = 'From ' + (Yr $minS) + ' to today'; d = 'The world in any year: slide through five thousand years and watch states appear and vanish.'; pic = @('catalan-atlas', 'tabula-rogeriana', 'cantino-planisphere', 'piri-reis-map') }
  countries    = @{ t = 'Country Histories'; s = 'Each present-day country, told through the states on its soil.'; h = '/countries/'; k = "$($CPAGE.Count) countries"; d = 'The history of each present-day country, told through the states that lay on its soil.'; pic = @('great-wall-of-china', 'machu-picchu', 'petra') }
  centuries    = @{ t = 'Centuries'; s = 'World history one century at a time, with a map of each.'; h = '/centuries/'; k = "$($CENTPAGES.Count) centuries"; d = 'World history one century at a time: the great powers, key events, people and a map.'; pic = @('bayeux-tapestry', 'battle-of-hastings', 'magna-carta') }
  years        = @{ t = 'Year by Year'; h = '/years/'; k = $YEARLIST.Count.ToString('N0') + ' years'; d = 'What happened in a single year: its events, the people born and the people who died, the states founded and ended.'; pic = @('primary-chronicle') }
  people       = @{ t = 'People'; s = 'Rulers, thinkers and explorers, century by century.'; h = '/people/'; k = $PPL.Count.ToString('N0') + ' people'; d = 'Rulers, thinkers, artists and explorers, century by century and region by region, with a chart of who lived when.'; pic = @('las-meninas') }
  timeline     = @{ t = 'World Timeline'; h = '/timeline'; k = 'Every state'; d = 'Five thousand years of states and empires on one line, region by region: see who lived alongside whom.'; pic = @('standard-of-ur') }
  explorer     = @{ t = 'Power Curves'; h = '/explorer'; k = 'Rise and fall charts'; d = "Compare the rise and fall of $($POLS.Count) states and empires on one timeline."; pic = @('pax-romana', 'trajans-column', 'roman-legion') }
  race         = @{ t = 'Rise and Fall Race'; h = '/race'; k = "$($POLS.Count) to race"; d = 'Up to four states and empires race year by year: who led, when they overtook each other and how long each held on.'; pic = @('charioteer-of-delphi') }
  compare      = @{ t = 'Compare Two Profiles'; h = '/compare'; k = "$($EMPS.Count) profiles"; d = 'Any two side by side, cultures, states, religions or movements: when each lived, their facts and their key events on one line of time.'; pic = @('rosetta-stone') }
  new          = @{ t = 'What' + [char]0x2019 + 's New'; h = '/new'; k = 'Release notes'; d = 'What the Institute has added and changed, newest first, and every page that appeared in the last thirty days.'; pic = @('printing-press') }
  connections  = @{ t = 'Connections'; h = '/connections'; k = $POL['links'].Count.ToString('N0') + ' links'; d = 'Who succeeded, conquered, ruled or merged with whom: the states as one network.'; pic = @('congress-of-berlin', 'treaty-of-tordesillas', 'congress-of-vienna') }
  paths        = @{ t = 'Reading Paths'; s = 'Themed routes, from the Silk Road to the steppe empires.'; h = '/paths/'; k = "$($RP.Count) paths"; d = 'Themed routes across profiles and entries, from the Silk Road to the steppe empires.'; pic = @('marco-polo', 'ibn-battuta', 'zheng-he') }
  write        = @{ t = 'Write in Ancient Scripts'; h = '/write'; k = '12 languages'; d = 'Cuneiform, hieroglyphs, Linear B, runes, Brahmi and more: a keyboard that shows every sign with its sound, and your writing as a picture.'; pic = @('rosetta-stone', 'code-of-hammurabi') }
  faiths       = @{ t = 'Faith Maps'; h = '/faiths'; k = "$($FAITH.Count) religions"; d = 'Where each religion began, how it spread and where it last lived on, century by century on a turning globe.'; pic = @('borobudur', 'hagia-sophia') }
  speeches     = @{ t = 'Great Speeches'; h = '/speeches/'; k = "$($SPS.Count) speeches"; d = 'The words that moved history: the setting, the key passage, what followed, and the complete text where it is free to read.'; pic = @('pericles', 'cicero', 'abraham-lincoln') }
  today        = @{ t = 'Today in History'; h = '/today-in-history/'; k = $nTih.ToString('N0') + ' events'; d = 'What happened on each day of the year, across five thousand years.'; pic = @('mesoamerican-long-count-calendar', 'anglo-saxon-chronicle') }
  glossary     = @{ t = 'Glossary'; h = '/encyclopedia/glossary'; k = "$($TERMS.Count) terms"; d = 'Offices, institutions, laws and ideas of the past, each explained in a sentence.'; pic = @('code-of-hammurabi', 'corpus-juris-civilis', 'domesday-book') }
  quiz         = @{ t = 'History Quiz'; h = '/quiz'; k = 'New every day'; d = 'Guess the empire, person, event or place from four clues, or practise as long as you like.'; pic = @('rosetta-stone', 'sphinx', 'great-sphinx-of-giza') }
  games        = @{ t = 'Games'; h = '/games'; k = 'Twenty games'; d = 'Picture puzzles, word hunts, timelines, the ranks of past societies, a globe, a daily Connections and a daily Crossword: games with real pictures and real dates, for every age.'; pic = @('pythian-games') }
  inventions   = @{ t = 'Inventions Tree'; h = '/inventions'; k = "$($INVN.Count) inventions"; d = 'From stone tools to the World Wide Web: when and where each invention and discovery first appeared, what it built on and what it led to.'; pic = @('printing-press', 'magnetic-compass') }
  songs        = @{ t = 'Songs in History'; h = '/songs/'; k = "$($SONGS.Count) songs"; d = 'Hymns, anthems, laments and folk songs handed down through history: who made them, what they say, their words in the original and in English, and a performance.'; pic = @('cantigas-de-santa-maria', 'god-save-the-king') }
  societies    = @{ t = 'Social Ladders'; h = '/societies/'; k = "$($SOCS.Count) societies"; d = 'From emperor to enslaved: how societies ranked their people, how many stood on each rung and how they rose or fell. Be born into one by chance.'; pic = @('feudalism', 'standard-of-ur') }
  governance   = @{ t = 'Forms of Government'; h = '/governance'; k = "$(@($EMPS | Where-Object { [string]$_['kind'] -eq 'government' }).Count) forms"; d = 'Who should rule? From chiefdoms and city-states to monarchies, republics, democracies and dictatorships: how each form works, and the case for and against it.'; pic = @('roman-senate', 'althing', 'magna-carta') }
  flashcards   = @{ t = 'Flashcards'; h = '/flashcards'; k = "$($FCN.ToString('N0')) cards"; d = 'Terms, faces, capitals and dates in decks of cards: the ones you miss come back sooner, the ones you know wait longer.'; pic = @('house-of-wisdom', 'imperial-examination') }
  passport     = @{ t = 'My Passport'; h = '/passport'; k = 'Your stamps'; d = 'The pages you read, the centuries you visit and the games you play, with stamps to collect. Kept in your own browser.'; pic = @('xuanzang') }
  kids         = @{ t = 'Kids corner'; h = '/kids'; k = 'For young explorers'; d = 'Pyramids, knights, Vikings and explorers: picture stories, a fact of the day and games for younger readers.'; pic = @('great-pyramid-of-giza') }
  start        = @{ t = 'Find Your Way In'; h = '/start'; k = 'Four questions'; d = 'Tell us what draws you to history and get the reading paths and tools that suit you.'; pic = @('piri-reis-map', 'cantino-planisphere', 'tabula-rogeriana') }
  community    = @{ t = 'Community'; h = '/community'; k = 'Readers and writers'; d = 'Essays and opinions from the Institute''s readers, and a place to share your own.'; pic = @('althing', 'roman-forum') }
  contributors = @{ t = 'Write for Us'; h = '/contributors'; k = 'Contribute'; d = 'Research, write or check facts with the Institute: three ways to take part.'; pic = @('book-of-kells', 'johannes-gutenberg') }
  series       = @{ t = 'Research Series'; h = '/research-series'; k = "$($ESSAYS.Count) essays"; d = 'Essays on how states rose and fell, and how people ruled, ranked, worshipped, wrote, invented and sang.'; pic = @('thucydides', 'ibn-khaldun', 'edward-gibbon') }
  teachers     = @{ t = "Teachers' Corner"; h = '/teachers/'; k = "$($wsN.path + $wsN.century) worksheets"; d = 'Printable worksheets with answer keys on the reading paths and the centuries, and ideas for teaching with the site.'; pic = @('john-amos-comenius', 'sankore-madrasah') }
  lives        = @{ t = 'Great Lives'; h = '/life/'; k = "$(@($EMPS | Where-Object { [string]$_['kind'] -eq 'life' }).Count) lives"; d = 'Rulers, thinkers, prophets and rebels told in full: their early years, what they did, who opposed them and what they left.'; pic = @('alexander-the-great', 'napoleon', 'cleopatra-vii') }
  cities       = @{ t = 'Cities'; h = '/city/'; k = "$(@($EMPS | Where-Object { [string]$_['kind'] -eq 'city' }).Count) cities"; d = 'Great cities through time: who founded them, who ruled them, how people lived there, and the sieges and disasters they came through.'; pic = @('constantinople', 'samarkand', 'rome') }
  battles      = @{ t = 'Battles'; h = '/battle/'; k = "$(@($EMPS | Where-Object { [string]$_['kind'] -eq 'battle' }).Count) battles"; d = 'The two sides, the ground and the fighting, with a plan of the field to play phase by phase.'; pic = @('battle-of-hastings', 'battle-of-waterloo', 'battle-of-cannae') }
  myths        = @{ t = 'Myths and Conspiracies'; h = '/myths/'; k = "$(@($EMPS | Where-Object { [string]$_['kind'] -eq 'myth' }).Count) claims"; d = 'Popular claims about the past, true or false: how each began, what the evidence shows and how it lives on.'; pic = @('donation-of-constantine', 'prester-john', 'great-sphinx-of-giza') }
  fiction      = @{ t = 'History in Fiction and Art'; h = '/fiction/'; k = "$(@($EMPS | Where-Object { [string]$_['kind'] -eq 'fiction' }).Count) works"; d = 'Novels, plays, films, paintings and comics that tell real history, each set beside what happened.'; pic = @('liberty-leading-the-people', 'the-raft-of-the-medusa', 'the-third-of-may-1808') }
  cultures     = @{ t = 'Cultures and Peoples'; h = '/culture/'; k = "$(@($EMPS | Where-Object { [string]$_['kind'] -eq 'culture' }).Count) cultures"; d = 'Life before and beside the states: the first farmers and city-builders, the steppe and the sea peoples, and peoples living today.'; pic = @('mohenjo-daro', 'knossos', 'stonehenge') }
  religions    = @{ t = 'Faiths Side by Side'; h = '/religions'; k = "$(@($EMPS | Where-Object { [string]$_['kind'] -eq 'religion' }).Count) religions"; d = 'Every religion in one table: when it began, its teachers and scriptures, its followers today, and its lives, works and map.'; pic = @('dome-of-the-rock', 'borobudur', 'hagia-sophia') }
  works        = @{ t = 'Great Works'; h = '/work/'; k = "$(@($EMPS | Where-Object { [string]$_['kind'] -eq 'work' }).Count) works"; d = 'Texts and monuments in full: how each was made, what it holds, how it was received and how it survived.'; pic = @('parthenon', 'taj-mahal', 'great-pyramid-of-giza') }
  empires      = @{ t = 'Empires and States'; h = '/empire/'; k = "$(@($EMPS | Where-Object { -not $_['kind'] }).Count) profiles"; d = 'The great powers in full: how each rose, ruled, fought, traded and fell, with its power curve, key events and map.'; pic = @('colosseum', 'persepolis', 'forbidden-city') }
  relprofiles  = @{ t = 'Religions'; h = '/religion/'; k = "$(@($EMPS | Where-Object { [string]$_['kind'] -eq 'religion' }).Count) religions"; d = 'Faiths living and vanished, each in full: its beginnings, beliefs, spread and legacy, with a map of its centuries.'; pic = @('hagia-sophia', 'kaaba', 'borobudur') }
  languages    = @{ t = 'Languages'; h = '/language/'; k = "$(@($EMPS | Where-Object { [string]$_['kind'] -eq 'language' }).Count) languages"; d = 'From Sumerian to Swahili: where each language came from, who wrote in it and what it left, with a keyboard for its script.'; pic = @('rosetta-stone', 'behistun-inscription') }
  mythology    = @{ t = 'Mythology'; h = '/mythology/'; k = "$(@($EMPS | Where-Object { [string]$_['kind'] -eq 'mythology' }).Count) traditions"; d = 'Every tradition in one place: its sources, its cosmos, its gods and heroes, and the family tree that joins them.'; pic = @('zeus', 'athena', 'shiva') }
  gods         = @{ t = 'Gods A to Z'; h = '/god/'; k = (@($PROFURL.Values | Where-Object { $_ -eq '/god/' }).Count).ToString('N0') + ' gods and heroes'; d = 'Gods, goddesses, heroes and spirits of every tradition, each with a page of its own and its place in the family.'; pic = @('shiva', 'athena', 'zeus') }
  ideologies   = @{ t = 'Ideologies'; h = '/ideology/'; k = "$(@($EMPS | Where-Object { [string]$_['kind'] -eq 'ideology' }).Count) ideologies"; d = 'From liberalism to Legalism: where each set of ideas came from, what it holds, its record in power and what its critics say.'; pic = @('karl-marx', 'john-locke', 'adam-smith') }
  movements    = @{ t = 'Movements'; h = '/movement/'; k = "$(@($EMPS | Where-Object { [string]$_['kind'] -eq 'movement' }).Count) movements"; d = 'Causes that changed their world: their background and aims, the people who led them, what they won and what they left.'; pic = @('frederick-douglass', 'mary-wollstonecraft', 'martin-luther') }
  worlds       = @{ t = 'Worlds of History'; h = '/worlds/'; k = "$(@(Get-ChildItem "$Repo\worlds" -File | Where-Object { $_.Name -ne 'index' -and $_.Name -notlike '.*' }).Count) worlds"; d = 'The Frankish, Anglo-Saxon, Gothic and Papal worlds, Korea, the Sahel empires and the Maya: each gathers its profiles, rulers, states and entries in one place.'; pic = @('charlemagne', 'theodoric-the-great', 'mansa-musa') }
  journeys     = @{ t = 'Journeys on the Globe'; h = '/journeys'; k = 'Stop by stop'; d = 'Great journeys on a turning globe, one stop at a time: Alexander, Xuanzang, Ibn Battuta, Zheng He, Magellan and more.'; pic = @('ibn-battuta', 'marco-polo', 'zheng-he') }
  dynasties    = @{ t = 'Ruling Houses'; h = '/encyclopedia/dynasties'; k = 'Dynasties'; d = 'The ruling houses of the encyclopedia, region by region, with their members and family trees.'; pic = @('louis-xiv', 'elizabeth-i', 'akbar') }
  quotations   = @{ t = 'Quotations'; h = '/encyclopedia/quotations'; k = 'In their words'; d = 'What people of the past said and wrote, each quotation with its work, its translator and how the words reach us.'; pic = @('socrates', 'confucius', 'cicero') }
  wars         = @{ t = 'Wars'; h = '/encyclopedia/wars'; k = 'Every war'; d = 'The wars of the encyclopedia by region, oldest first, each with its battles, sieges and treaties.'; pic = @('thirty-years-war', 'hundred-years-war', 'peloponnesian-war') }
  discover     = @{ t = 'Discover'; h = '/discover'; k = 'Look around'; d = 'Pictures first: a wall of people, places, works and events to look through before you read.'; pic = @('machu-picchu', 'great-wall-of-china', 'angkor-wat') }
  todayinst    = @{ t = 'Today' + [char]0x2019 + 's Page'; h = '/today'; k = 'Every day'; d = 'The day in one place: its anniversary, the people born on it, the song of the day and the daily games.'; pic = @('book-of-hours', 'astrolabe', 'sundial') }
  now          = @{ t = 'History Now'; h = '/now'; k = 'In the news'; d = 'History in the news with its background on the site, the anniversaries coming up, and what is new here.'; pic = @('rosetta-stone', 'antikythera-mechanism') }
  dataset      = @{ t = 'Open Data'; h = '/dataset'; k = 'Free data'; d = "The states register ($($POL['nodes'].Count.ToString('N0')) states, $($POL['links'].Count.ToString('N0')) relations) and the power curves, free to reuse."; pic = @('rhind-mathematical-papyrus', 'moscow-mathematical-papyrus', 'domesday-book') }
}
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Forms of government (/governance, Release C, 31 Oct 2026): the hub of the 20 government profiles. Script-level names
# start with gov (PowerShell names ignore case). Blocks: gov-lede, gov-forms (the forms by who rules, emblem, span and
# teaser), gov-chart (the register's states by recorded kind, century by century: GOV_CHART for governance.js, and the
# numbers as a table), gov-table (power, legitimacy and choice of rulers, from empire-facts.js)
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
Say 'forms of government'
$govGroups = @(
  @('one', 'Rule by one', 'A single ruler holds supreme power, by inheritance, election or force.', @('Absolute monarchy', 'Constitutional monarchy', 'Elective monarchy', 'Tyranny', 'Dictatorship')),
  @('few', 'Rule by a few', 'A small group governs: the well-born, the rich, the clergy, the officers or a single party.', @('Aristocracy', 'Oligarchy', 'Theocracy', 'Military junta', 'One-party state')),
  @('many', 'Rule by the many', 'The citizens govern themselves, in person or through those they elect.', @('Direct democracy', 'Republic', 'Parliamentary democracy', 'Presidential democracy')),
  @('other', 'Other ways of ordering a state', 'Forms defined by how power is divided, shared out or held over others.', @('Chiefdom', 'Nomadic confederation', 'City-state', 'Feudalism', 'Federation', 'Colonial rule')))
$govRows = @{}; foreach ($em in $EMPS) { if ([string]$em['kind'] -eq 'government') { $govRows[[string]$em['name']] = $em } }
$govNames = @($govGroups | ForEach-Object { $_[3] }); $govBad = @($govNames | Where-Object { -not $govRows.ContainsKey($_) }) + @($govRows.Keys | Where-Object { $govNames -notcontains $_ })
if ($govBad.Count) { throw ('Forms of government: not both in the hub''s groups and in EMPIRES: ' + ($govBad -join ', ')) }
$govSdText = [IO.File]::ReadAllText("$Repo\shared-data.js", $U8)
$govInfo = @{}; foreach ($m in [regex]::Matches($govSdText, '(?m)^  ("(?:[^"\\]|\\.)*"): ("(?:[^"\\]|\\.)*"),?\r?$')) { $nm = $JSS.Deserialize($m.Groups[1].Value, [string]); if ($govRows.ContainsKey($nm)) { $govInfo[$nm] = $JSS.Deserialize($m.Groups[2].Value, [string]) } }
$govSdText = $null
$govFacts = @{}; foreach ($m in [regex]::Matches([IO.File]::ReadAllText("$Repo\empire-facts.js", $U8), '(?m)^  ("(?:[^"\\]|\\.)*"): (\{power:.*\}),?\r?$')) {
  $nm = $JSS.Deserialize($m.Groups[1].Value, [string]); $f = @{}
  foreach ($k in [regex]::Matches($m.Groups[2].Value, '(\w+):("(?:[^"\\]|\\.)*")')) { $f[$k.Groups[1].Value] = $JSS.Deserialize($k.Groups[2].Value, [string]) }
  $govFacts[$nm] = $f
}
foreach ($nm in $govNames) { if (-not $govInfo.ContainsKey($nm) -or -not $govFacts.ContainsKey($nm)) { throw "Forms of government: no teaser or no facts for $nm" } }
function GovYear($y, $c) { $(if ($c) { 'c. ' } else { '' }) + $(if ([int]$y -lt 0) { "$(-[int]$y) BCE" } else { "$([int]$y)" }) }
function GovSpan($em) { (GovYear $em['start'] $em['circa']) + ' – ' + $(if ($null -eq $em['end']) { 'today' } else { GovYear $em['end'] $em['endCirca'] }) }
$govSb = New-Object Text.StringBuilder
foreach ($g in $govGroups) {
  [void]$govSb.Append('<section class="gv-group" id="gv-' + $g[0] + '" aria-labelledby="gv-' + $g[0] + '-t"><h3 class="gv-group-t" id="gv-' + $g[0] + '-t">' + (Hx $g[1]) + ' <span class="n">' + @($g[3]).Count + '</span></h3><p class="gv-group-d">' + (Hx $g[2]) + '</p><ul class="gv-cards">')
  foreach ($nm in $g[3]) {
    $em = $govRows[$nm]; $th = "/logos/thumbs/$nm.png"
    [void]$govSb.Append('<li><a class="gv-card" href="' + (ProfUrl $nm) + '">' + $(if (Test-Path -LiteralPath (Join-Path $Repo ($th.TrimStart('/') -replace '/', '\'))) { '<img src="' + (Hx $th) + '" alt="" width="52" height="52" loading="lazy">' } else { '' }) +
      '<span class="gv-card-b"><span class="gv-card-t">' + (Hx $nm) + '</span><span class="gv-card-y">' + (Hx (GovSpan $em)) + '</span><span class="gv-card-d">' + (Hx $govInfo[$nm]) + '</span></span></a></li>')
  }
  [void]$govSb.Append('</ul></section>')
}
SetBlock "$Repo\governance" 'gov-forms' $govSb.ToString()
SetBlock "$Repo\governance" 'gov-lede' ('<p class="ref-lede">How ' + $govNames.Count + ' forms of government have worked, from the chiefdoms of the first farming peoples to the parliaments and federations of today: who held power in each, how rulers were chosen, and the case made for and against them.</p>')
# the chart: every state of the register alive in the middle of each century (the 21st: 2020), by its recorded kind
$govKinds = @(
  @('Monarchies', 1, @('kingdom', 'empire', 'principality', 'duchy', 'county', 'margraviate', 'electorate', 'sultanate', 'emirate', 'khanate', 'caliphate', 'princely-state', 'crusader-state')),
  @('Republics and city-states', 0, @('republic', 'city-state', 'imperial-city')),
  @('Church states', 2, @('theocracy', 'prince-bishopric')),
  @('Chiefdoms and confederations', 3, @('chiefdom', 'tribal-confederation', 'nomadic-confederation')),
  @('Colonies and protectorates', 4, @('colony', 'protectorate')),
  @('Other', 5, @('other')))
$govOf = @{}; for ($i = 0; $i -lt $govKinds.Count; $i++) { foreach ($t in $govKinds[$i][2]) { $govOf[$t] = $i } }
$govYears = @(); for ($y = -2950; $y -le 1950; $y += 100) { $govYears += $y }; $govYears += 2020
$govCount = New-Object 'int[,]' $govKinds.Count, $govYears.Count; $govUnmapped = @{}
foreach ($nd in $POL['nodes']) {
  if ($null -eq $nd['s']) { continue }
  $t = [string]$nd['t']; if (-not $govOf.ContainsKey($t)) { $govUnmapped[$t] = 1; continue }
  $s = [double]$nd['s']; $e = if ($null -eq $nd['e']) { 2025 } else { [double]$nd['e'] }
  for ($j = 0; $j -lt $govYears.Count; $j++) { if ($s -le $govYears[$j] -and $e -ge $govYears[$j]) { $govCount[$govOf[$t], $j]++ } }
}
if ($govUnmapped.Count) { throw ('Forms of government: register kinds without a group: ' + (@($govUnmapped.Keys) -join ', ')) }
$govLabels = @($govYears | ForEach-Object { Century ([int]$_) })
$govJs = '{"c":[' + (($govLabels | ForEach-Object { Js $_ }) -join ',') + '],"y":[' + ($govYears -join ',') + '],"s":[' +
  ((0..($govKinds.Count - 1) | ForEach-Object { $i = $_; '[' + (Js $govKinds[$i][0]) + ',' + $govKinds[$i][1] + ',[' + ((0..($govYears.Count - 1) | ForEach-Object { $govCount[$i, $_] }) -join ',') + ']]' }) -join ',') + ']}'
$govTb = New-Object Text.StringBuilder
[void]$govTb.Append('<details class="gv-numbers"><summary>Show the numbers</summary><div class="gv-tablewrap"><table class="gv-ntable"><thead><tr><th scope="col">Century</th>' + (($govKinds | ForEach-Object { '<th scope="col">' + (Hx $_[0]) + '</th>' }) -join '') + '<th scope="col">All</th></tr></thead><tbody>')
for ($j = $govYears.Count - 1; $j -ge 0; $j--) {
  $sum = 0; for ($i = 0; $i -lt $govKinds.Count; $i++) { $sum += $govCount[$i, $j] }
  [void]$govTb.Append('<tr><th scope="row">' + (Hx $govLabels[$j]) + '</th>' + ((0..($govKinds.Count - 1) | ForEach-Object { '<td>' + $govCount[$_, $j].ToString('N0', $INV) + '</td>' }) -join '') + '<td>' + $sum.ToString('N0', $INV) + '</td></tr>')
}
[void]$govTb.Append('</tbody></table></div></details>')
SetBlock "$Repo\governance" 'gov-chart' ('<p class="gv-p">The ' + $POL['nodes'].Count.ToString('N0', $INV) + ' states of the Institute''s register, by the kind each is recorded as, counted in the middle of every century: the kingdoms and empires that dominate the record from the first dynasties, the republics and city-states of the Mediterranean, Italy and the modern world, the colonies of the European empires and their passing.</p>' +
  '<div class="gv-chart" id="gv-chart"><noscript><p class="pass-note">The chart needs JavaScript; the numbers are below.</p></noscript></div>' +
  '<script>window.GOV_CHART=' + $govJs + ';</script>' + $govTb.ToString())
# the comparison: who holds power, from where, how chosen
$govCmp = New-Object Text.StringBuilder
[void]$govCmp.Append('<div class="gv-tablewrap"><table class="gv-cmp"><thead><tr><th scope="col">Form</th><th scope="col">Power held by</th><th scope="col">Legitimacy from</th><th scope="col">How rulers are chosen</th></tr></thead>')
foreach ($g in $govGroups) {
  [void]$govCmp.Append('<tbody><tr class="gv-cmp-g"><th scope="rowgroup" colspan="4">' + (Hx $g[1]) + '</th></tr>')
  foreach ($nm in $g[3]) { $f = $govFacts[$nm]; [void]$govCmp.Append('<tr><th scope="row"><a href="' + (ProfUrl $nm) + '">' + (Hx $nm) + '</a></th><td>' + (Hx $f['power']) + '</td><td>' + (Hx $f['legitimacy']) + '</td><td>' + (Hx $f['chosen']) + '</td></tr>') }
  [void]$govCmp.Append('</tbody>')
}
[void]$govCmp.Append('</table></div>')
SetBlock "$Repo\governance" 'gov-table' $govCmp.ToString()
Say "forms of government: $($govNames.Count) forms; chart $($govYears.Count) centuries"

function HubCard($s, [string]$cls) {
  $img = PicOf $s.pic
  '<li><a class="' + $cls + '" href="' + $s.h + '">' + $(if ($img) { '<span class="' + $cls + '-img"><img src="' + $img + '" alt="" loading="lazy"></span>' } else { '<span class="' + $cls + '-img ' + $cls + '-mono" aria-hidden="true">' + (Hx $s.t.Substring(0, 1)) + '</span>' }) +
    '<span class="' + $cls + '-b"><span class="' + $cls + '-k">' + (Hx $s.k) + '</span><span class="' + $cls + '-t">' + (Hx $s.t) + '</span><span class="' + $cls + '-d">' + (Hx $(if ($cls -eq 'door' -and $s.s) { $s.s } else { $s.d })) + '</span></span></a></li>'
}
SetBlock "$Repo\atlas" 'atlas-presets' (($PRESETS | ForEach-Object { '<button type="button">' + (Hx $_[0]) + '</button>' }) -join '')   # in the page, so the map does not move when atlas.js runs
SetBlock "$Repo\atlas" 'atlas-centuries' ('<ul class="cty-chips atl-cents">' + (($CENTPAGES | ForEach-Object { '<li><a href="/centuries/' + (CenturySlug $_) + '">' + (Hx (CentTitle $_)) + '</a></li>' }) -join '') + '</ul>')
# the hub by the menus' subjects (23 Nov 2026): each group has an id (#hub-people …) that its menu links
$HUBGROUPS = @(@('People', @('lives', 'people', 'dynasties', 'cultures', 'societies', 'quotations', 'speeches')), @('Places', @('atlas', 'worlds', 'cities', 'countries', 'empires', 'states', 'journeys', 'connections', 'explorer')),
  @('Events', @('today', 'battles', 'wars', 'timeline', 'centuries', 'years', 'now')), @('Ideas', @('relprofiles', 'religions', 'faiths', 'mythology', 'gods', 'myths', 'governance', 'ideologies', 'movements', 'languages', 'works', 'inventions', 'songs', 'fiction')),
  @('Play', @('games', 'quiz', 'todayinst', 'flashcards', 'write', 'race', 'kids', 'passport')), @('Read', @('discover', 'encyclopedia', 'profiles', 'paths', 'series', 'glossary', 'compare', 'start')),
  @('The Institute', @('new', 'teachers', 'dataset', 'community', 'contributors')))
SetBlock "$Repo\research" 'hub' (($HUBGROUPS | ForEach-Object { '<section class="hub-group" id="hub-' + (($_[0].ToLower()) -replace '[^a-z]+', '-') + '" aria-label="' + $_[0] + '"><h2 class="hub-group-t">' + $_[0] + '</h2><ul class="hub-grid' + $(switch (@($_[1]).Count) { 5 { ' hub-5' } 6 { ' hub-6' } 9 { ' hub-6' } default { '' } }) + '">' + (($_[1] | ForEach-Object { HubCard $SECTIONS[$_] 'hub-card' }) -join '') + '</ul></section>' }) -join '')
# the home page's doors: read, explore, and the lighter ways in (a day's events, speeches, games, the Kids corner)
SetBlockIf "$Repo\index" 'home-doors' ('<ul class="doors">' + ((@('profiles', 'encyclopedia', 'states', 'atlas', 'countries', 'centuries', 'people', 'paths') | ForEach-Object { HubCard $SECTIONS[$_] 'door' }) -join '') + '</ul>')
# the home page's section tiles (front-door round, 21 Dec 2026): a picture, the section's name and its count; the names
# are the menus' own. A third field names the tile's picture where the section card's own is a map or was used (chosen by
# eye on a sheet as the tiles crop them); a tile's picture is never a tile's before it.
$homeTiles = @(@('empires', ''), @('lives', ''), @('mythology', ''), @('battles', ''), @('cities', '', 'samarkand'), @('relprofiles', ''), @('songs', ''), @('myths', ''), @('worlds', '', 'mansa-musa'), @('fiction', 'Fiction and Art'), @('atlas', '', 'tabula-rogeriana'), @('inventions', ''))
$homeTileSeen = @{}
SetBlockIf "$Repo\index" 'home-sections' ('<ul class="hs-grid">' + (($homeTiles | ForEach-Object { $htS = $SECTIONS[$_[0]]; $htImg = ''; foreach ($htP in $(if ($_.Count -gt 2) { @($_[2]) } else { $htS.pic })) { if ($BY.ContainsKey($htP) -and $BY[$htP].img -and -not $homeTileSeen.ContainsKey($htP)) { $htImg = $BY[$htP].img; $homeTileSeen[$htP] = 1; break } }
  '<li><a class="hs-tile" href="' + $htS.h + '"><span class="hs-pic">' + $(if ($htImg) { '<img src="' + $htImg + '" alt="" loading="lazy" decoding="async">' } else { '' }) + '</span><span class="hs-cap"><b>' + (Hx $(if ($_[1]) { $_[1] } else { $htS.t })) + '</b><i>' + (Hx $htS.k) + '</i></span></a></li>' }) -join '') + '</ul>')
# "Try it yourself" on the home page (31 Oct 2026, to draw readers in): the interactive tools, each with a big picture, a
# line and what to do: [section, title, line, call, address]
$HOMETRY = @(@('societies', 'Be born into history', 'Chance places you in a society of the past, as birth placed most people: emperor, peasant or enslaved.', 'Be born', '/societies/?born=1#born'),
  @('inventions', 'Trace an invention back', 'From the World Wide Web back to stone tools: what each invention built on, and who made it first.', 'Open the tree', '/inventions'),
  @('race', 'Race the empires', 'Pick up to four states and empires and watch them rise and fall, year by year, on one track.', 'Start a race', '/race'),
  @('write', 'Write your name in hieroglyphs', 'Or in cuneiform, runes or Linear B: every sign with its sound, and your writing as a picture.', 'Start writing', '/write#ancient-egyptian'),
  @('faiths', 'Watch a faith spread', 'Where each religion began and how it travelled, century by century on a turning globe.', 'Open the maps', '/faiths'),
  @('kids', 'For young explorers', 'Pyramids, knights and Vikings: picture stories, a fact of the day and games for younger readers.', 'Visit the Kids Corner', '/kids'))
SetBlockIf "$Repo\index" 'home-try' ('<ul class="tries">' + ((@($HOMETRY | ForEach-Object { $trS = $SECTIONS[$_[0]]; $trImg = PicOf $trS.pic
  '<li><a class="try" href="' + $_[4] + '"><span class="try-img">' + $(if ($trImg) { '<img src="' + $trImg + '" alt="" loading="lazy">' } else { '' }) + '</span><span class="try-b"><span class="try-k">' + (Hx $trS.t) + '</span><span class="try-t">' + (Hx $_[1]) + '</span><span class="try-d">' + (Hx $_[2]) + '</span><span class="try-go">' + (Hx $_[3]) + ' &rarr;</span></span></a></li>' })) -join '') + '</ul>')
# "Today's Number" on the home page (4 Nov 2026): figures counted from the data, each with the page it comes from; the
# page's inline script shows one a day (UTC day times a prime stride), drawn before the first paint (build:home-numbers)
$hnL = New-Object Collections.Generic.List[string]
function HomeNum([int]$n, [string]$t, [string]$h) { $script:hnL.Add('[' + $n + ',' + (Js $t) + ',' + (Js $h) + ']') }
HomeNum $NENT 'entries in the encyclopedia: people, places, wars, works and ideas' '/encyclopedia/'
HomeNum @($POL['nodes']).Count 'states on record, from the first city-states to the countries of today' '/state/'
HomeNum $EMPS.Count 'profiles of states, empires, faiths, languages, cultures, movements and ideas' '/profiles'
foreach ($hk in @(@('religion', 'religions'), @('language', 'languages'), @('culture', 'cultures and peoples'), @('movement', 'movements'), @('government', 'forms of government'), @('ideology', 'ideologies'), @('work', 'great works of writing and building'), @('life', 'great lives told in full'), @('city', 'cities told through time'), @('battle', 'battles told in full'), @('fiction', 'novels, plays, films and paintings that tell real history'), @('myth', 'myths and conspiracies, true or false'))) {
  $hc = @($EMPS | Where-Object { [string]$_['kind'] -eq $hk[0] }).Count; if ($hc) { HomeNum $hc ($hk[1] + ' with a full profile of their own') ('/' + $(if ($hk[0] -eq 'polity') { 'empire' } else { $hk[0] }) + '/') } }
HomeNum $SPS.Count 'great speeches, each with its setting and what followed' '/speeches/'
HomeNum $SONGS.Count 'songs handed down through history, with their stories' '/songs/'
HomeNum $INVN.Count 'inventions and discoveries on the tree, each linked to what it built on' '/inventions'
HomeNum $RP.Count 'reading paths through history, stop by stop' '/paths/'
HomeNum $SOCS.Count 'societies whose ranks, from ruler to enslaved, the social ladders set out' '/societies/'
HomeNum $PPL.Count 'people in the encyclopedia, from rulers and rebels to thinkers and explorers' '/people/'
# states founded in each century, where the register records ten or more
$hnF = @{}; foreach ($hn in $POL['nodes']) { if ($null -ne $hn['s'] -and -not $hn['x']) { $hcc = Century ([int]$hn['s']); if ($CENTSET.ContainsKey($hcc)) { $hnF[$hcc] = 1 + $(if ($hnF.ContainsKey($hcc)) { $hnF[$hcc] } else { 0 }) } } }
foreach ($hcc in $CENTPAGES) { if ($hnF.ContainsKey($hcc) -and $hnF[$hcc] -ge 10) { HomeNum $hnF[$hcc] ('states on record were founded in the ' + $hcc) ('/centuries/' + (CenturySlug $hcc)) } }
# the inventions of each lane
foreach ($hl in $INVCATS.Keys) { $hc = @($INVN.Values | Where-Object { $_.cat -eq $hl }).Count; if ($hc) { HomeNum $hc ('inventions and discoveries in the lane ' + $INVCATS[$hl].ToLowerInvariant()) ('/inventions') } }
SetBlockIf "$Repo\index" 'home-numbers' ('<script>var HOME_NUMS=[' + ($hnL -join ',') + '];</script>')
Say "home page: $($hnL.Count) numbers for Today's Number"
# /connections names the register's size in its title and og:title ("Connections Map of 5,468 States"): kept current
$cnF = "$Repo\connections"; $cnT = [IO.File]::ReadAllText($cnF, $U8)
$cnT2 = [regex]::Replace($cnT, 'Connections Map of [\d,]+ States', 'Connections Map of ' + @($POL['nodes']).Count.ToString('N0', $INV) + ' States')
if ([EpochBuild.W]::WriteIfChanged($cnF, $cnT2)) { $NWRITE++ }
$hmS = New-Object System.Collections.Generic.List[object]; $hmP = New-Object System.Collections.Generic.List[object]; $hmG = @('home', 20.0, -10.0); $hmN = 0   # the hero's still globe: tilted as home-globe.js tilts the rising one
foreach ($n in $POL['nodes']) { if (-not (Alive $n 1000)) { continue }; $hmN++; $q0 = $STATEXY[[string]$n['id']]; if (-not $q0 -or $q0[2]) { continue }; $hl = $STATELL[[string]$n['id']]; $q = GXY $hmG $hl[0] $hl[1]; if ($q[3] -le 0.02) { continue }; if ($n['p']) { $hmP.Add($q) } else { $hmS.Add($q) } }
$hm = @(((DotPath 'map-dot-s' $hmS) + (DotPath 'map-dot-p' $hmP)), $hmN)
# the hero globe's points: the states of 1000 CE as [lng100, lat100, profile] triplets (the page spins them client-side)
$hg = New-Object Text.StringBuilder
foreach ($n in $POL['nodes']) {
  if (-not (Alive $n 1000)) { continue }
  $q = $STATEXY[[string]$n['id']]; if (-not $q -or $q[2]) { continue }   # approximate places stay off the hero, as on the flat strip
  $ll = [EpochGeo.G]::Inv([double]$q[0], [double]$q[1])
  if ($hg.Length) { [void]$hg.Append(',') }
  [void]$hg.Append([int][Math]::Round($ll[0] * 100)).Append(',').Append([int][Math]::Round($ll[1] * 100)).Append(',').Append($(if ($n['p']) { 1 } else { 0 }))
}
# the hero globe's years (front-door round, 21 Dec 2026): every state with a firm place as [lng100, lat100, first year,
# last year (9999 = alive today), kind: 0 a state, 1 one with a profile, 2 one of the great empires], with the empires'
# names, and the years of the states that have no firm place (x: counted, not drawn), so the globe can run through the ages. A file of its own: the globe turns at 1000 CE until it arrives, and
# goes on doing so if it never does.
$hyGreat = @{}; foreach ($e in $EMPS) { if (-not $e['kind'] -and -not $e['id']) { $hyGreat['/empire/' + [EpochBuild.W]::ToSlug([string]$e['name'])] = 1 } }
$hy = New-Object Text.StringBuilder; $hyX = New-Object Text.StringBuilder; $hyNames = New-Object System.Collections.Generic.List[string]; $hyI = 0
foreach ($n in $POL['nodes']) {
  if ($null -eq $n['s']) { continue }
  $hyS = [int][Math]::Round([double]$n['s']); $hyE = $(if ($null -eq $n['e']) { 9999 } else { [int][Math]::Round([double]$n['e']) })
  $q = $STATEXY[[string]$n['id']]
  if (-not $q -or $q[2]) { if ($hyX.Length) { [void]$hyX.Append(',') }; [void]$hyX.Append($hyS).Append(',').Append($hyE); continue }   # no firm place: counted, not drawn
  $ll = [EpochGeo.G]::Inv([double]$q[0], [double]$q[1]); $hyK = $(if ($n['p'] -and $hyGreat.ContainsKey([string]$n['p'])) { 2 } elseif ($n['p']) { 1 } else { 0 })
  if ($hy.Length) { [void]$hy.Append(',') }
  [void]$hy.Append([int][Math]::Round($ll[0] * 100)).Append(',').Append([int][Math]::Round($ll[1] * 100)).Append(',').Append($hyS).Append(',').Append($hyE).Append(',').Append($hyK)
  if ($hyK -eq 2) { $hyNames.Add('"' + $hyI + '":' + (Js ([string]$n['n']))) }
  $hyI++
}
$hyT = 'var HOME_YEARS={s:[' + $hy.ToString() + '],n:{' + ($hyNames -join ',') + '},x:[' + $hyX.ToString() + ']};' + "`n"; $hyV = [EpochBuild.W]::Sha1($hyT).Substring(0, 10)
if ([EpochBuild.W]::WriteIfChanged("$Repo\maps\home-years.js", $hyT)) { $NWRITE++ }
Say "home globe: $hyI states with their years, $($hyNames.Count) great empires named"
SetBlock "$Repo\index" 'home-map' ('<figure class="home-map"><a id="hg-link" href="/atlas?year=1000" aria-label="Open the atlas at this year">' + (MapGlobe $hmG $hm[0] 'Globe: the states that existed in the year 1000' 'map-world') + '<canvas id="home-globe" aria-hidden="true" hidden></canvas>' + '</a><figcaption class="hg-cap"><span class="hg-year" id="hg-year">1000 CE</span><span class="hg-line"><b id="hg-n">' + $hm[1] + '</b> states on record</span><span class="hg-ctl" id="hg-ctl"><button type="button" class="hg-play" id="hg-play" aria-label="Pause the years"></button><input type="range" class="hg-range" id="hg-range" min="0" max="1000" value="525" aria-label="Year"></span><a class="hg-atlas" id="hg-atlas" href="/atlas?year=1000">See this year in the atlas</a><span class="hg-hint">Drag the globe to turn it</span></figcaption>' +
  '<script>var HOME_GLOBE=[' + $hg.ToString() + '];var HOME_GLOBE_SRC="/maps/globe-land.js?v=' + $GLOBEV + '";var HOME_YEARS_SRC="/maps/home-years.js?v=' + $hyV + '";</script></figure>')
SetBlockIf "$Repo\index" 'home-centuries' ('<ol class="cen-bars cen-bars-home">' + (($CENTPAGES | ForEach-Object { $ii = $CENTINFO[$_]; '<li><a href="/centuries/' + $ii.slug + '" title="' + (Hx (CentTitle $_)) + ': ' + $ii.alive + ' states"><span class="cen-bar" style="height:' + ([Math]::Max(2, $ii.alive / $maxA * 100)).ToString('0.0', $INV) + '%"></span><span class="cen-lbl">' + (Hx (($_ -replace ' century', '') -replace ' BCE', ' BC')) + '</span></a></li>' }) -join '') + '</ol>')
SetBlockIf "$Repo\index" 'home-countries' ('<ul class="cty-chips">' + ((@($CINFO.Keys | Sort-Object @{ e = { $CINFO[$_].n }; Descending = $true } | Select-Object -First 18) | ForEach-Object { '<li><a href="/countries/' + $CINFO[$_].slug + '">' + (Hx $_) + ' <span>' + $CINFO[$_].n + '</span></a></li>' }) -join '') + '<li><a class="cty-all" href="/countries/">All ' + $CPAGE.Count + ' countries &rarr;</a></li></ul>')

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Open data (/dataset): the states register and the power curves as CSV and JSON (root files, CC BY 4.0)
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
function Csv($v) { $s = [string]$v; if ($s -match '[",\r\n]') { return '"' + $s.Replace('"', '""') + '"' }; return $s }
function IntOrBlank($v) { if ($null -eq $v) { '' } else { [string][int][Math]::Round([double]$v) } }
$LOCSRC = @{ 0 = 'capital'; 1 = 'recorded location'; 2 = 'capital'; 3 = 'capital (matched by name)'; 4 = 'set by hand'; 5 = 'approximate (within its recorded borders)'; 9 = 'approximate (centre of the present-day country)' }
$odNodes = @($POL['nodes'] | Sort-Object @{ e = { if ($null -eq $_['s']) { 1e9 } else { [double]$_['s'] } } }, @{ e = { [string]$_['id'] } })
# the 94 empires carry no capital in the register: take it from their key facts (empire-facts.js)
$FACTCAP = @{}; foreach ($m in [regex]::Matches([IO.File]::ReadAllText("$Repo\empire-facts.js", $U8), '(?m)^  "([^"]+)": \{capital:"((?:[^"\\]|\\.)*)"')) { $FACTCAP[$m.Groups[1].Value] = $m.Groups[2].Value }
$csvS = New-Object Text.StringBuilder(1500000); $jsS = New-Object Text.StringBuilder(2500000)
[void]$csvS.Append("id,name,type,region,broad_region,start_year,end_year,approximate_dates,capital,present_day_countries,latitude,longitude,location_source,profile_url,page_url`n")
$nPlaced = 0
foreach ($n in $odNodes) {
  $id = [string]$n['id']; $g = $GEOD[$id]; $lat = ''; $lng = ''; $ls = ''
  if ($g) { $lat = ([double]$g[0]).ToString('0.###', $INV); $lng = ([double]$g[1]).ToString('0.###', $INV); $ls = $LOCSRC[[int]$g[2]]; if ([int]$g[2] -ne 9 -and [int]$g[2] -ne 5) { $nPlaced++ } }
  $mo = (@($n['mo']) | Where-Object { $_ } | ForEach-Object { [string]$_ }) -join '; '
  $rgl = if ($n['rg']) { RegionLabel ([string]$n['rg']) } else { '' }
  $prof = if ($n['p']) { $SITE + [string]$n['p'] } else { '' }
  $cap = [string]$n['c']; if (-not $cap -and $n['p'] -and $EMPURL.ContainsKey([string]$n['p'])) { $cap = [string]$FACTCAP[[string]$EMPURL[[string]$n['p']]['name']] }
  [void]$csvS.Append((@($id, [string]$n['n'], [string]$n['t'], $rgl, [string]$n['b'], (IntOrBlank $n['s']), (IntOrBlank $n['e']), $(if ($n['x']) { 'yes' } else { '' }), $cap, $mo, $lat, $lng, $ls, $prof, ($SITE + (StateUrl $n))) | ForEach-Object { Csv $_ }) -join ',').Append("`n")
  if ($jsS.Length) { [void]$jsS.Append(",`n") }
  [void]$jsS.Append('{"id":' + (Js $id) + ',"name":' + (Js ([string]$n['n'])) + ',"type":' + (Js ([string]$n['t'])) + ',"region":' + (Js $rgl) + ',"broad_region":' + (Js ([string]$n['b'])) +
    ',"start_year":' + $(if ($null -eq $n['s']) { 'null' } else { IntOrBlank $n['s'] }) + ',"end_year":' + $(if ($null -eq $n['e']) { 'null' } else { IntOrBlank $n['e'] }) + ',"approximate_dates":' + $(if ($n['x']) { 'true' } else { 'false' }) +
    ',"capital":' + $(if ($cap) { Js $cap } else { 'null' }) + ',"present_day_countries":[' + ((@($n['mo']) | Where-Object { $_ } | ForEach-Object { Js ([string]$_) }) -join ',') + ']' +
    ',"latitude":' + $(if ($lat) { $lat } else { 'null' }) + ',"longitude":' + $(if ($lng) { $lng } else { 'null' }) + ',"location_source":' + $(if ($ls) { Js $ls } else { 'null' }) +
    ',"profile_url":' + $(if ($prof) { Js $prof } else { 'null' }) + ',"page_url":' + (Js ($SITE + (StateUrl $n))) + '}')
}
$csvR = New-Object Text.StringBuilder(600000); $jsR = New-Object Text.StringBuilder(900000); $nRel = 0
[void]$csvR.Append("source_id,relation,target_id,from_year,until_year`n")
foreach ($l in $POL['links']) {
  $s = [string]$l['s']; $t = [string]$l['t']; if (-not ($NODE.ContainsKey($s) -and $NODE.ContainsKey($t))) { continue }
  [void]$csvR.Append((@($s, [string]$l['r'], $t, (IntOrBlank $l['f']), (IntOrBlank $l['u'])) | ForEach-Object { Csv $_ }) -join ',').Append("`n")
  if ($jsR.Length) { [void]$jsR.Append(",`n") }
  [void]$jsR.Append('{"source_id":' + (Js $s) + ',"relation":' + (Js ([string]$l['r'])) + ',"target_id":' + (Js $t) + ',"from_year":' + $(if ($null -eq $l['f']) { 'null' } else { IntOrBlank $l['f'] }) + ',"until_year":' + $(if ($null -eq $l['u']) { 'null' } else { IntOrBlank $l['u'] }) + '}')
  $nRel++
}
$odHead = '"source":"The Epoch Institute","url":"' + $SITE + '/dataset","licence":"CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)","citation":"The Epoch Institute (' + $YEAR + '). States Register [Data set]. ' + $SITE + '/dataset"'
$OD = [ordered]@{
  'epoch-institute-states.csv' = $csvS.ToString(); 'epoch-institute-state-relations.csv' = $csvR.ToString()
  'epoch-institute-states.json' = '{' + $odHead + ",`n" + '"states":[' + "`n" + $jsS.ToString() + "`n],`n" + '"relations":[' + "`n" + $jsR.ToString() + "`n]}`n"
}
# power curves: one row per turning point (the score 0-10 at that year, scaled to the profile's own peak)
$csvP = New-Object Text.StringBuilder(200000); $jsP = New-Object Text.StringBuilder(400000); $nPts = 0
[void]$csvP.Append("name,region,profile_url,year,score`n")
foreach ($em in $POLS) {
  $nm = [string]$em['name']; $url = $SITE + '/empire/' + [EpochBuild.W]::ToSlug($nm); $pts = $em['points']
  foreach ($pt in $pts) { [void]$csvP.Append((@($nm, [string]$em['region'], $url, (IntOrBlank $pt[0]), ([double]$pt[1]).ToString('0.##', $INV)) | ForEach-Object { Csv $_ }) -join ',').Append("`n"); $nPts++ }
  if ($jsP.Length) { [void]$jsP.Append(",`n") }
  [void]$jsP.Append('{"name":' + (Js $nm) + ',"region":' + (Js ([string]$em['region'])) + ',"profile_url":' + (Js $url) + ',"start_year":' + (IntOrBlank $pts[0][0]) + ',"end_year":' + (IntOrBlank $pts[-1][0]) + ',"peak_year":' + (IntOrBlank (PeakYear $em)) +
    ',"points":[' + (($pts | ForEach-Object { '[' + (IntOrBlank $_[0]) + ',' + ([double]$_[1]).ToString('0.##', $INV) + ']' }) -join ',') + ']}')
}
$OD['epoch-institute-power-curves.csv'] = $csvP.ToString()
$OD['epoch-institute-power-curves.json'] = '{"source":"The Epoch Institute","url":"' + $SITE + '/dataset","licence":"CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)","note":"Interpretive scores (0-10) at each turning point, scaled to each profile''s own peak: compare shapes, not sizes.","profiles":[' + "`n" + $jsP.ToString() + "`n]}`n"
$ODSIZE = @{}; foreach ($f in $OD.Keys) { if ([EpochBuild.W]::WriteIfChanged("$Repo\$f", $OD[$f])) { $NWRITE++ }; $ODSIZE[$f] = $U8.GetByteCount($OD[$f]) }
function FileSize([string]$f) { $b = $ODSIZE[$f]; if ($b -ge 1MB) { ($b / 1MB).ToString('0.0', $INV) + ' MB' } else { [string][Math]::Max(1, [Math]::Round($b / 1KB)) + ' KB' } }
function Dl([string]$f, [string]$label) { '<a class="od-dl-btn" href="/' + $f + '" download>' + $label + ' <span>' + (FileSize $f) + '</span></a>' }
# the page's block: two datasets, their downloads, columns and sample rows, and the Dataset JSON-LD
$minY = [int](($POL['nodes'] | Where-Object { $null -ne $_['s'] } | ForEach-Object { [double]$_['s'] } | Measure-Object -Minimum).Minimum)
function IsoYear([int]$y) { if ($y -le 0) { $iy = $y + 1; '-' + ([Math]::Abs($iy)).ToString('0000') } else { $y.ToString('0000') } }
$minP = [int](($POLS | ForEach-Object { [double]$_['points'][0][0] } | Measure-Object -Minimum).Minimum)
$sample = @('kingdom-of-france', 'joseon', 'ayutthaya-kingdom', 'kingdom-of-zimbabwe', 'republic-of-venice', 'kingdom-of-hawaii') | Where-Object { $NODE.ContainsKey($_) } | ForEach-Object { $NODE[$_] }
$sampleP = @('Roman Empire', 'Mongol Empire', 'Ottoman Empire', 'Mali Empire') | Where-Object { $EMPURL.ContainsKey('/empire/' + [EpochBuild.W]::ToSlug($_)) } | ForEach-Object { $EMPURL['/empire/' + [EpochBuild.W]::ToSlug($_)] }
function Spark($em) {   # a small line of the power curve
  $pts = $em['points']; $x0 = [double]$pts[0][0]; $x1 = [double]$pts[-1][0]; $w = [Math]::Max(1, $x1 - $x0)
  '<svg class="od-spark" viewBox="0 0 120 30" aria-hidden="true"><polyline points="' + (($pts | ForEach-Object { ((([double]$_[0] - $x0) / $w) * 118 + 1).ToString('0.#', $INV) + ',' + (29 - [double]$_[1] * 2.8).ToString('0.#', $INV) }) -join ' ') + '"/></svg>'
}
$ldStates = '{"@type":"Dataset","@id":"' + $SITE + '/dataset#states","name":"The Epoch Institute States Register","description":' + (Js ("Every state recorded by The Epoch Institute: $($odNodes.Count.ToString('N0')) kingdoms, empires, principalities, republics and chiefdoms from $(Yr $minY) to today, with years, type, region, capital, present-day countries and map position, and $($nRel.ToString('N0')) dated relations between them (succession, conquest, vassalage, union, colonial rule).")) +
  ',"url":"' + $SITE + '/dataset","identifier":"' + $SITE + '/dataset#states","keywords":["historical states","world history","gazetteer","empires","kingdoms","historical geography"],"license":"https://creativecommons.org/licenses/by/4.0/","isAccessibleForFree":true,"creator":' + $ORG + ',"publisher":' + $ORG +
  ',"temporalCoverage":"' + (IsoYear $minY) + '/' + $YEAR + '","spatialCoverage":{"@type":"Place","name":"World"},"variableMeasured":["start year","end year","type of state","region","capital","present-day countries","latitude","longitude","relation between states"]' +
  ',"distribution":[{"@type":"DataDownload","encodingFormat":"text/csv","contentUrl":"' + $SITE + '/epoch-institute-states.csv"},{"@type":"DataDownload","encodingFormat":"text/csv","contentUrl":"' + $SITE + '/epoch-institute-state-relations.csv"},{"@type":"DataDownload","encodingFormat":"application/json","contentUrl":"' + $SITE + '/epoch-institute-states.json"}]}'
$ldCurves = '{"@type":"Dataset","@id":"' + $SITE + '/dataset#curves","name":"The Epoch Institute Power Curves","description":' + (Js "The Institute's interpretive power curves for $($POLS.Count) state and empire profiles: a score from 0 to 10 at each turning point of a state's history, scaled to its own peak. They describe the shape of a state's rise and fall, not its absolute size.") +
  ',"url":"' + $SITE + '/dataset","identifier":"' + $SITE + '/dataset#curves","keywords":["empires","rise and fall","historical power","world history"],"license":"https://creativecommons.org/licenses/by/4.0/","isAccessibleForFree":true,"creator":' + $ORG + ',"publisher":' + $ORG +
  ',"temporalCoverage":"' + (IsoYear $minP) + '/' + $YEAR + '","variableMeasured":["year","power score (0-10, scaled to the profile''s peak)"]' +
  ',"distribution":[{"@type":"DataDownload","encodingFormat":"text/csv","contentUrl":"' + $SITE + '/epoch-institute-power-curves.csv"},{"@type":"DataDownload","encodingFormat":"application/json","contentUrl":"' + $SITE + '/epoch-institute-power-curves.json"}]}'
$odHtml = '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"DataCatalog","name":"The Epoch Institute Open Data","url":"' + $SITE + '/dataset","publisher":' + $ORG + ',"dataset":[{"@id":"' + $SITE + '/dataset#states"},{"@id":"' + $SITE + '/dataset#curves"}]},' + $ldStates + ',' + $ldCurves + ']}</script>' + "`n" +
  '<section class="od-set" id="states" aria-labelledby="od-states"><p class="od-kicker">Dataset 1</p><h2 class="od-title" id="od-states">The States Register</h2>' +
  '<p class="od-desc">Every state the Institute has recorded, from ' + (Hx (Yr $minY)) + ' to today: kingdoms, empires, principalities, republics and chiefdoms, with their years, type, region, capital, present-day countries and map position, and the dated relations between them: who succeeded, conquered, ruled or merged with whom.</p>' +
  '<ul class="od-facts"><li><b>' + $odNodes.Count.ToString('N0') + '</b> states</li><li><b>' + $nRel.ToString('N0') + '</b> relations</li><li><b>' + $nPlaced.ToString('N0') + '</b> placed at a capital or seat</li><li><b>' + $REGIONS.Count + '</b> regions</li></ul>' +
  '<div class="od-dl">' + (Dl 'epoch-institute-states.csv' 'States, CSV') + (Dl 'epoch-institute-state-relations.csv' 'Relations, CSV') + (Dl 'epoch-institute-states.json' 'Both, JSON') + '</div>' +
  '<div class="od-table-wrap"><table class="dataset-table"><caption>Six rows of the register</caption><thead><tr><th>Name</th><th>Type</th><th>Years</th><th>Capital</th><th>Today</th><th>Position</th></tr></thead><tbody>' +
  (($sample | ForEach-Object { $g = $GEOD[[string]$_['id']]; '<tr><td><a href="' + (StateUrl $_) + '">' + (Hx ([string]$_['n'])) + '</a></td><td>' + (Hx (TypeLabel $_['t'])) + '</td><td>' + (Hx (SpanShort $_['s'] $_['e'])) + '</td><td>' + (Hx ([string]$_['c'])) + '</td><td>' + (Hx ((@($_['mo']) | Select-Object -First 2) -join ', ')) + '</td><td>' + $(if ($g) { ([double]$g[0]).ToString('0.0', $INV) + ', ' + ([double]$g[1]).ToString('0.0', $INV) } else { '' }) + '</td></tr>' }) -join '') + '</tbody></table></div>' +
  '<details class="od-cols"><summary>The columns</summary><dl>' +
  '<dt>States file</dt><dd>id (as in /state/&lt;id&gt;), name, type, region, broad_region, start_year and end_year (negative = BCE; an empty end year: the state exists today), approximate_dates, capital, present_day_countries (separated by &#8220;; &#8221;; empty for most of the 94 great empires, which spanned many), latitude and longitude, location_source (capital, recorded location, capital matched by name, set by hand, or approximate: the centre of the present-day country), profile_url, page_url.</dd>' +
  '<dt>Relations file</dt><dd>source_id, relation, target_id, from_year, until_year. Relations: ' + (Hx ((@($POL['links'] | ForEach-Object { [string]$_['r'] } | Sort-Object -Unique)) -join ', ')) + '. A succession is stored once, as successor-of.</dd></dl></details>' +
  '<p class="od-explore">Explore it on the site: <a href="/atlas">the Atlas</a> · <a href="/state/">States</a> · <a href="/connections">Connections</a> · <a href="/countries/">Country histories</a></p></section>' + "`n" +
  '<section class="od-set" id="curves" aria-labelledby="od-curves"><p class="od-kicker">Dataset 2</p><h2 class="od-title" id="od-curves">Power Curves</h2>' +
  '<p class="od-desc">The curves behind the <a href="/explorer">Empire Explorer</a> and the profiles&#8217; &#8220;Rise &amp; fall&#8221; charts: a score from 0 to 10 at each turning point of a state&#8217;s history. They are the Institute&#8217;s interpretive judgements, based on the works cited in each profile, and every curve is scaled to its own peak: compare the shapes, not the sizes.</p>' +
  '<ul class="od-facts"><li><b>' + $POLS.Count + '</b> profiles</li><li><b>' + $nPts.ToString('N0') + '</b> points</li><li><b>' + (Hx (Yr $minP)) + '</b> to today</li></ul>' +
  '<div class="od-dl">' + (Dl 'epoch-institute-power-curves.csv' 'Curves, CSV') + (Dl 'epoch-institute-power-curves.json' 'Curves, JSON') + '</div>' +
  '<div class="od-table-wrap"><table class="dataset-table"><caption>Four of the curves</caption><thead><tr><th>Profile</th><th>Years</th><th>Peak</th><th>Points</th><th>Curve</th></tr></thead><tbody>' +
  (($sampleP | ForEach-Object { $p0 = $_['points']; '<tr><td><a href="/empire/' + [EpochBuild.W]::ToSlug([string]$_['name']) + '">' + (Hx ([string]$_['name'])) + '</a></td><td>' + (Hx (SpanShort $p0[0][0] $p0[-1][0])) + '</td><td>' + (Hx (Yr (PeakYear $_))) + '</td><td>' + $p0.Count + '</td><td>' + (Spark $_) + '</td></tr>' }) -join '') + '</tbody></table></div>' +
  '<details class="od-cols"><summary>The columns</summary><dl><dt>CSV</dt><dd>One row per point: name, region, profile_url, year (negative = BCE), score (0&#8211;10).</dd><dt>JSON</dt><dd>One object per profile: name, region, profile_url, start_year, end_year, peak_year and points as [year, score] pairs.</dd></dl></details></section>'
SetBlock "$Repo\dataset" 'open-data' $odHtml
# four more tables (people, songs, inventions, the entries and Wikidata): scripts/tools/make-open-data.js writes the files
# and the page's build:open-data-more block
foreach ($odL in (& $songExe "$PSScriptRoot\tools\make-open-data.js")) { Say $odL }
if ($LASTEXITCODE) { throw 'open data: scripts/tools/make-open-data.js failed (above)' }
Say ("open data: {0} states ({1} placed), {2} relations, {3} curve points" -f $odNodes.Count, $nPlaced, $nRel, $nPts)

# stale generated pages (entries, states or days that no longer exist)
$htPlain = "# Generated by scripts/build-pages.ps1: the pages in this folder are extensionless HTML.`n<FilesMatch `"^[a-z0-9-]+$`">`n  ForceType text/html`n</FilesMatch>`n"
foreach ($dir in 'countries', 'centuries', 'paths', 'speeches', 'years', 'people', 'essays', 'articles', 'teachers', 'societies', 'songs') { if ([EpochBuild.W]::WriteIfChanged("$Repo\$dir\.htaccess", $htPlain)) { $NWRITE++ } }
$nDel = 0
foreach ($dir in 'encyclopedia', 'encyclopedia\browse', 'encyclopedia\conflicts', 'state', 'state\browse', 'today-in-history', 'countries', 'centuries', 'paths', 'speeches', 'years', 'people', 'essays', 'articles', 'teachers', 'societies', 'songs') {
  $full = Join-Path $Repo $dir; if (-not (Test-Path $full)) { continue }
  foreach ($f in Get-ChildItem $full -File) {
    if ($f.Extension -or $f.Name -eq 'index' -or $f.Name.StartsWith('.')) { continue }
    if (-not $WROTE.ContainsKey($f.FullName.ToLowerInvariant())) { Remove-Item $f.FullName; $nDel++ }
  }
}

# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
# Search: search-pages.js (the site's own pages: country histories, centuries, speeches, paths, essays, the tools, and
# the years that have a page) and search-index.js packed: a slug that follows from its name is written 0 and restored
# by a line in the file itself (so every reader of SEARCH_INDEX keeps working), and a row with a picture ends in 1.
# Both versions are stamped into shared-nav.js.
# ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
Say 'search: site pages and the packed index'
$ORDW = @('', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth',
  'seventeenth', 'eighteenth', 'nineteenth', 'twentieth', 'twenty-first', 'twenty-second', 'twenty-third', 'twenty-fourth', 'twenty-fifth', 'twenty-sixth', 'twenty-seventh', 'twenty-eighth', 'twenty-ninth', 'thirtieth')
$sgRows = New-Object System.Collections.Generic.List[string]
function SgRow([string]$n, [string]$h, [string]$k, [string]$a) { $sgRows.Add('[' + (Js $n) + ',' + (Js $h) + ',' + (Js $k) + ',' + (Js $a) + ']') }
# the tools and section pages under plain names, and the words people use for them
$HANDP = @(@('World Atlas', '/atlas', 'atlas|map|maps|world map|globe|historical maps|what was here|history near me|states near me|history of my town'), @('World Timeline', '/timeline', 'timeline|chronology|time line'),
  @('Country Histories', '/countries/', 'countries|country histories'), @('History by Century', '/centuries/', 'centuries|century'), @('Year by Year', '/years/', 'years|year pages'),
  @('People in History', '/people/', 'people|who lived when'), @('Power Curves', '/explorer', 'empire explorer|explorer|power curves|rise and fall chart'),
  @('Rise and Fall Race', '/race', 'race|rise and fall race|empire race|bar chart race|compare empires|strongest empire'),
  @('Compare Two Profiles', '/compare', 'compare|compare cultures|compare civilisations|compare civilizations|compare religions|side by side|versus|vs'),
  @("What's New", '/new', "what's new|whats new|new pages|recent additions|updates|release notes|changelog"),
  @('Where Is This Song From?', '/games#songq', 'song game|where is this song from|guess the song|song quiz'),
  @('Finish the Line', '/games#line', 'finish the line|finish the lyric|next line|lyrics game|song lines'),
  @('Quote Cipher', '/games#cipher', 'quote cipher|cipher|cryptogram|code puzzle|secret code'),
  @('Connections Map', '/connections', 'connections map|relations|network of states'), @('Reading Paths', '/paths/', 'paths|reading paths|where to start reading'),
  @('Great Speeches', '/speeches/', 'speeches|famous speeches'), @('Myths and Conspiracies', '/myths/', 'myths|myth|historical myths|history myths|misconceptions|common misconceptions|conspiracy theories|conspiracy|hoaxes|hoax|forgeries|true or false|fact or myth|debunked|misquotations|apocryphal'), @('History in Fiction and Art', '/fiction/', 'fiction|historical fiction|historical films|history films|films about history|historical novels|novels about history|history paintings|historical accuracy|real story|true story|fact and fiction|how accurate'), @('Songs in History', '/songs/', 'songs|song|music|folk songs|hymns|anthems|national anthems|lyrics|song lyrics|protest songs|laments|lullabies|work songs|spirituals|history of music|old songs|ancient songs'),
@('Write in Ancient Scripts', '/write', 'write|scripts|cuneiform|hieroglyphs|runes|ancient alphabets|scribe'),
  @('Faith Maps', '/faiths', 'faith maps|spread of religions|religion maps'), @('History Quiz', '/quiz', 'quiz|daily quiz|trivia'),
  @('Inventions Tree', '/inventions', 'inventions|inventions tree|history of inventions|timeline of inventions|inventions and discoveries|discoveries|history of technology|who invented|first invented|history of science|history of medicine'),
  @('Forms of Government', '/governance', 'forms of government|types of government|systems of government|political systems|government|governments|who should rule|six forms of government|kinds of government'),
  @('Support the Institute', '/support', 'support|support the institute|donate|donation|ko-fi|friends of the institute|help the institute'),
  @('Privacy', '/privacy', 'privacy|cookies|cookie settings|data|gdpr|analytics'),
  @('Terms and Licences', '/terms', 'terms|licence|license|licences|copyright|reuse|cc by-sa|attribution'),
  @('Worlds of History', '/worlds/', 'worlds of history|civilisations|civilizations|peoples|frankish|anglo-saxon|gothic|papal|gallic|korean|maya|sahel'),
  @('Picture Credits', '/credits/', 'picture credits|image credits|photo credits|credits|wikimedia commons|attribution'),
  @('Journeys on the Globe', '/journeys', 'journeys|voyages|travels|routes|expeditions|ibn battuta travels|marco polo route|magellan voyage|zheng he voyages|silk road journey|hijra route|voyage of the beagle|lewis and clark route|long march route'),
  @('Faiths Side by Side', '/religions', 'religions compared|compare religions|world religions|faiths side by side|founders of religions|scriptures|holy books|sacred texts'),
  @('How the Institute Works', '/method', 'method|methodology|sources|editorial policy|how we work|fact checking|reliability|ai'),
  @('Corrections', '/corrections', 'corrections|errata|mistakes|errors|fact check'),
  @('Language Research Prize 2027', '/language-research-prize', 'prize|language research prize|research prize|competition|research competition|paper competition|essay competition|mother language day|international mother language day|21 february|ekushey|language movement|linguistics competition|young scholars'),
  @('What the Data Shows', '/findings', 'findings|data findings|statistics|how long do states last|lifespan of states|how long empires last|ibn khaldun data|charts'),
  @('Social Ladders', '/societies/', 'social ladders|social hierarchy|social hierarchies|social classes|social class|social structure|class system|caste system|feudal system|feudal pyramid|born into history|order the ranks'),
  @('Flashcards', '/flashcards', 'flashcards|flash cards|cards|memorise|memorize|revision|revise|spaced repetition'),
  @('History Games', '/games', 'games|play|crossword|word hunt|emblem pairs|globe hunt|which came first|guess the year|daily ten|picture puzzle|connections game|order the ages'), @('Who Said It?', '/games#said', 'who said it|quotes|famous quotes|quotations|sayings'),
  @('Kids Corner', '/kids', 'kids|children|for kids|kids mode'), @('Glossary', '/encyclopedia/glossary', 'glossary|terms|definitions'), @('Ruling Houses and Dynasties', '/encyclopedia/dynasties', 'dynasties|ruling houses|royal houses|royal families|dynasty|house of'), @('Wars and Their Battles', '/encyclopedia/wars', 'wars|battles|list of wars|wars of history|battles by war'),
  @('Find Your Way In', '/start', 'start|where to begin|beginners|what kind of reader'), @('Quotations', '/encyclopedia/quotations', 'quotations|quotes|famous quotes|sayings|in their words|who said'), @(('Today' + [char]0x2019 + 's Page'), '/today', 'today|todays page|today at the institute|daily|my day|what is on today|todays games'), @('History Now', '/now', 'now|history now|news|history news|archaeology news|headlines|in the news|anniversaries|coming anniversaries|upcoming anniversaries'), @('Your Birthday in History', '/today-in-history/#birthday', 'birthday|my birthday|born on this day|what happened on my birthday|day i was born'), @('Advent Calendar of History', '/advent', 'advent|advent calendar|christmas calendar|december doors|24 doors'), @('My Week of Games', '/weekly', 'my week|weekly|week of games|daily games results'), @('Discover', '/discover', 'discover|browse|pictures|gallery|look around|explore in pictures|picture wall'), @('Past Games', '/past-games', 'past games|earlier puzzles|previous puzzles|archive|games archive|yesterday''s puzzle|old puzzles|play past days'), @('My Passport', '/passport', 'passport|my history|stamps|my reading|my timeline|reading history'),
  @('Today in History', '/today-in-history/', 'today in history|on this day|this day in history|anniversaries'), @('Encyclopedia', '/encyclopedia/', 'encyclopedia|a-z|entries'),
  @('States', '/state/', 'states|register of states|kingdoms'), @('Profiles', '/profiles', 'profiles|empires|civilisations|civilizations'),
  @('Research Series', '/research-series', 'research series|essays'), @('Open Data', '/dataset', 'open data|dataset|download|csv'),
  @('Explore Everything', '/research', 'research hub|explore|explore everything|everything|all sections|site map|sitemap|contents|overview'), @("Teachers' Corner", '/teachers/', 'teachers|worksheets|classroom|lessons'),
  @('Community', '/community', 'community|articles by readers'), @('About the Institute', '/about', 'about|mission|who we are'),
  @('Write for the Institute', '/contributors', 'write for us|contributors|contribute'), @('Contact', '/contact', 'contact|email|suggest a correction'))
foreach ($hp in $HANDP) { SgRow $hp[0] $hp[1] 'page' $hp[2] }
# the Worlds of History (scripts/worlds.tsv "@slug TAB title" lines): found by their title and the people's name
foreach ($wtsvL in [IO.File]::ReadAllLines("$PSScriptRoot\worlds.tsv", $U8)) { if ($wtsvL.StartsWith('@')) { $wtsvP = $wtsvL.Split("`t"); $wtsvN = $wtsvP[1] -replace '^The ', '' -replace ' World$', ''; SgRow $wtsvP[1] ('/worlds/' + $wtsvP[0].Substring(1)) 'page' ($wtsvN.ToLower() + ' history|' + $wtsvN.ToLower() + ' world|' + $wtsvN.ToLower() + ' civilisation') } }
foreach ($m in ($CPAGE.Keys | Sort-Object)) { SgRow $m ('/countries/' + $CPAGE[$m]) 'country' ('history of ' + $m) }
foreach ($c in $CENTPAGES) {   # "15th century": also "fifteenth century" and "1400s"
  $cm = [regex]::Match($c, '^(\d+)[a-z]{2} century( BCE)?$'); $al = ''
  if ($cm.Success) { $cn = [int]$cm.Groups[1].Value; $bce = $(if ($cm.Groups[2].Success) { ' bce' } else { '' }); $al = $(if ($cn -lt $ORDW.Count) { $ORDW[$cn] + ' century' + $bce + '|' } else { '' }) + (($cn - 1) * 100) + 's' + $bce }
  SgRow (CentTitle $c) ('/centuries/' + (CenturySlug $c)) 'century' $al
}
foreach ($spx in $SPS) { SgRow ([string]$spx['title']) ('/speeches/' + [string]$spx['slug']) 'speech' ([string]$spx['speaker']) }
foreach ($sg in $SONGS) { $songAl = @([string]$sg['local'], ([string]$sg['title'] + ' lyrics'), ([string]$sg['title'] + ' meaning'), ([string]$sg['title'] + ' song')) | Where-Object { $_ -and $_ -ne [string]$sg['title'] }; SgRow ([string]$sg['title']) ('/songs/' + [string]$sg['slug']) 'song' ($songAl -join '|') }
foreach ($p in $RP) { SgRow ([string]$p['title']) ('/paths/' + [string]$p['slug']) 'path' '' }
foreach ($ey in $ESSAYS) { SgRow ([string]$ey.hd['title']) ('/essays/' + $ey.slug) 'essay' '' }
foreach ($so in $SOCS) { SgRow ('Social Hierarchy of ' + $so.of) ('/societies/' + $so.slug) 'ladder' ('social classes of ' + $so.of + '|social structure of ' + $so.of + '|' + $so.short + ' social hierarchy|' + $so.short + ' social classes') }
$sgText = "// search-pages.js - written by scripts/build-pages.ps1. Do not edit. The site's own pages for the search (header and /search):`n" +
  "// [name, address, kind, other names]; SEARCH_YEARS: the years that have a page (/years/<y>), BCE negative.`n" +
  "var SEARCH_PAGES = [`n" + ($sgRows -join ",`n") + "`n];`nvar SEARCH_YEARS = [" + ($YEARLIST -join ',') + "];`n"
if ([EpochBuild.W]::WriteIfChanged("$Repo\search-pages.js", $sgText)) { $NWRITE++ }
$SGV = [EpochBuild.W]::Sha1($sgText).Substring(0, 10)
# packing: slugs are made from names exactly as the restoring line does (accents dropped, lower case, & as "and", other
# runs of signs as "-"), and only for names that are plain ASCII once their accents are dropped, so both agree
$A0 = "[$([char]0x300)-$([char]0x36F)]"
function NameSlug([string]$n) { $d = $n.Normalize([Text.NormalizationForm]::FormD) -creplace $A0, ''; if ($d -match '[^\x00-\x7F]') { return $null }; (($d.ToLowerInvariant() -creplace '&', 'and') -creplace '[^a-z0-9]+', '-').Trim('-') }
function JsonStr([string]$lit) { if ($lit.IndexOf('\') -lt 0) { $lit.Substring(1, $lit.Length - 2) } else { [string]$JSS.DeserializeObject($lit) } }
$SIDEC = '(function () { for (var i = 0, r; i < SEARCH_INDEX.length; i++) { r = SEARCH_INDEX[i]; if (r[0] === 0) r[0] = r[1].normalize(''NFD'').replace(/[' + '\' + 'u0300-' + '\' + 'u036f]/g, '''').toLowerCase().replace(/&/g, ''and'').replace(/[^a-z0-9]+/g, ''-'').replace(/^-|-$/g, ''''); } })();   // packed by scripts/build-pages.ps1: a slug written 0 is made from its name'
$STRX = '"(?:[^"\\]|\\.)*"'
# make-home-data and make-search-states leave out empty trailing fields (no aliases, weight 0): a row that gets the
# picture flag has them written out ("" and 0) so the flag stays in its place
$rxE = [regex]"^\[(?<s>$STRX|0),(?<n>$STRX),(?<t>$STRX)(?:,(?<a>$STRX))?(?:,(?<w>-?[\d.]+))?(?:,[01])?\](?<c>,?)$"
$rxS = [regex]"^\[(?<s>$STRX),(?<n>$STRX),(?<t>$STRX)(?:,(?<a>$STRX))?(?:,[01])?\](?<c>,?)$"
$siIn = [IO.File]::ReadAllText("$Repo\search-index.js", $U8).Replace("`r`n", "`n").TrimEnd("`n")
$siOut = New-Object System.Collections.Generic.List[string]; $part = ''; $nZero = 0; $nE = 0; $nS = 0
$siSeen = New-Object 'System.Collections.Generic.HashSet[string]'; $siEClose = -1; $siRowSlugs = New-Object System.Collections.Generic.List[string]
foreach ($l in $siIn.Split("`n")) {
  if ($l.Contains('packed by scripts/build-pages.ps1')) { continue }
  if ($l.StartsWith('// search-index.js')) { $siOut.Add('// search-index.js - site-wide search over encyclopedia entries: [slug (0: made from the name, see the line after the list), name, type, aliases, weight 0-8, 1 if it has a picture]. Generated.'); continue }
  if ($l.StartsWith('// states (register')) { $siOut.Add('// states (register, /state/<id>): [id, name, type, aliases, 1 if it has a picture]. Generated from data/polities.json.'); continue }
  if ($l.StartsWith('var SEARCH_INDEX')) { $part = 'e' } elseif ($l.StartsWith('var SEARCH_STATES')) { $part = 's' }
  elseif ($l -eq '];') { if ($part -eq 'e') { $siEClose = $siOut.Count }; $siOut.Add($l); if ($part -eq 'e') { $siOut.Add($SIDEC) }; $part = ''; continue }
  $m = if ($part -eq 'e') { $rxE.Match($l) } elseif ($part -eq 's') { $rxS.Match($l) } else { $null }
  if (-not $m -or -not $m.Success) { $siOut.Add($l); continue }
  $name = JsonStr $m.Groups['n'].Value
  if ($part -eq 'e') {
    $made = NameSlug $name; $slug = if ($m.Groups['s'].Value -eq '0') { if (-not $made) { throw "search-index.js: no slug for $name" }; $made } else { JsonStr $m.Groups['s'].Value }
    [void]$siSeen.Add($slug); $siRowSlugs.Add($slug)
    $pic = $BY.ContainsKey($slug) -and $BY[$slug].img
    $al = $m.Groups['a'].Value; $wt = $m.Groups['w'].Value
    $tail = if ($pic) { ',' + $(if ($al) { $al } else { '""' }) + ',' + $(if ($wt) { $wt } else { '0' }) + ',1' } else { $(if ($al) { ',' + $al } else { '' }) + $(if ($wt) { $(if ($al) { '' } else { ',""' }) + ',' + $wt } else { '' }) }
    $siOut.Add('[' + $(if ($made -ceq $slug) { $nZero++; '0' } else { Js $slug }) + ',' + $m.Groups['n'].Value + ',' + $m.Groups['t'].Value + $tail + ']' + $m.Groups['c'].Value); $nE++
  } else {
    $id = JsonStr $m.Groups['s'].Value; $im = if ($STX.ContainsKey($id)) { [string]$STX[$id]['img'] } else { '' }
    $pic = $im -and (Test-Path (Join-Path $Repo ($im.TrimStart('/') -replace '/', '\')))
    $al = $m.Groups['a'].Value
    $siOut.Add('[' + $m.Groups['s'].Value + ',' + $m.Groups['n'].Value + ',' + $m.Groups['t'].Value + $(if ($al) { ',' + $al } elseif ($pic) { ',""' } else { '' }) + $(if ($pic) { ',1' } else { '' }) + ']' + $m.Groups['c'].Value); $nS++
  }
}
# Entries added since the index was last made (3 Nov 2026: the 325 entries added after 29 Oct, the songs, forms of
# government, ideologies and others, had no search row, no /search filters and no preview card, as make-home-data was
# not re-run): each gets a row at the end of SEARCH_INDEX (weight 0-8 = 1.5 x log2(1 + 2 x profiles naming it + state
# histories naming it), + 1 for a picture), its facets at the end of SEARCH_FACETS.e (centuries by Span, region by
# PersonRegion, as make-home-data wrote them; only when the facets matched the index before) and a preview card in
# data/enc-preview (its first two sentences within 280 characters, as make-previews did). An entry is added once:
# the next build finds its row.
function SiCent([int]$siY) { if ($siY -lt 0) { [int](-([Math]::Floor(-$siY / 100) + 1)) } else { [int]([Math]::Floor($siY / 100) + 1) } }
$siAdd = New-Object System.Collections.Generic.List[string]; $siFcAdd = New-Object System.Collections.Generic.List[string]
$siFcText = [IO.File]::ReadAllText("$Repo\search-facets.js", $U8); $siFcN = [regex]::Match($siFcText, '\{n:(\d+),ns:'); $siFcR = [regex]::Match($siFcText, 'R:(\[[^\]]*\])')
$siFcRI = @{}; if ($siFcR.Success) { $siI = 0; foreach ($siRn in [regex]::Matches($siFcR.Groups[1].Value, '"([^"]*)"')) { $siFcRI[$siRn.Groups[1].Value] = $siI; $siI++ } }
$siPvHave = @{}; $siPvAdd = @{}
foreach ($siF in Get-ChildItem "$Repo\data\enc-preview" -Filter *.json) { foreach ($siMm in [regex]::Matches([IO.File]::ReadAllText($siF.FullName, $U8), '"([a-z0-9-]+)":\{"n":')) { $siPvHave[$siMm.Groups[1].Value] = 1 } }
foreach ($siE in $ENT) {
  $siPic = [bool]$siE.img
  if (-not $siSeen.Contains($siE.slug)) {
    $siNp = @($siE.emp).Count; $siNst = if ($ESM -and $ESM[$siE.slug]) { @($ESM[$siE.slug][1]).Count } else { 0 }
    $siW = [int][Math]::Round(1.5 * [Math]::Log(1 + 2 * $siNp + $siNst, 2)) + $(if ($siPic) { 1 } else { 0 }); if ($siW -gt 8) { $siW = 8 }
    $siMade = NameSlug $siE.name
    $siAdd.Add('[' + $(if ($siMade -ceq $siE.slug) { $nZero++; '0' } else { Js $siE.slug }) + ',' + (Js $siE.name) + ',' + (Js $siE.type) + ',' + (Js ((@($siE.aka) | Where-Object { $_ }) -join '|')) + ',' + $siW + $(if ($siPic) { ',1' } else { '' }) + ']')
    $siSp = [EpochBuild.W]::Span($siE.dates); $siC1 = 0; $siC2 = 0; if ($siSp) { $siC1 = SiCent $siSp[0]; $siC2 = SiCent $siSp[$siSp.Length - 1] }
    $siRg = PersonRegion $siE; $siRi = if ($siRg -and $siFcRI.ContainsKey([string]$siRg)) { $siFcRI[[string]$siRg] } else { -1 }
    $siRowSlugs.Add($siE.slug)
    $siFcAdd.Add("[$siC1,$siC2,$siRi," + $(if ($siPic) { '1' } else { '0' }) + ']')
  }
  if (-not $siPvHave.ContainsKey($siE.slug)) {
    $siSm = ''; $siK = 0
    foreach ($siP in [EpochBuild.W]::Sentences($siE.desc)) { if ($siK -ge 2) { break }; $siCand = if ($siSm) { $siSm + ' ' + $siP } else { $siP }; if ($siCand.Length -gt 280) { break }; $siSm = $siCand; $siK++ }
    if (-not $siSm) { $siSm = [EpochBuild.W]::Summary($siE.desc, 280) }
    $siTy = if ($siE.type) { $siE.type.Substring(0, 1).ToUpperInvariant() + $siE.type.Substring(1) } else { '' }
    $siPf = if ($siE.slug -match '^[a-z]') { $siE.slug.Substring(0, 1) } else { '0' }
    if (-not $siPvAdd.ContainsKey($siPf)) { $siPvAdd[$siPf] = New-Object System.Collections.Generic.List[string] }
    $siPvAdd[$siPf].Add((Js $siE.slug) + ':{"n":' + (Js $siE.name) + ',"t":' + (Js $siTy) + ',"d":' + (Js $siE.dates) + ',"s":' + (Js $siSm) + ',"i":' + (Js $siE.img) + '}')
  }
}
if ($siAdd.Count) {
  if ($siEClose -lt 1) { throw 'search-index.js: the end of SEARCH_INDEX was not found' }
  if (-not $siOut[$siEClose - 1].EndsWith(',')) { $siOut[$siEClose - 1] = $siOut[$siEClose - 1] + ',' }
  $siOut.InsertRange($siEClose, [string[]]@($siAdd | ForEach-Object -Begin { $siQ = 0 } -Process { $siQ++; $_ + $(if ($siQ -lt $siAdd.Count) { ',' } else { '' }) }))
  if ($siFcN.Success -and [int]$siFcN.Groups[1].Value -eq $nE) {
    $siFcL = $siFcText.Replace("`r`n", "`n").Split("`n"); $siFcDone = $false
    for ($siI = 0; $siI -lt $siFcL.Count; $siI++) { if ($siFcL[$siI].StartsWith('e:[') -and $siFcL[$siI].EndsWith(']],')) { $siFcL[$siI] = $siFcL[$siI].Substring(0, $siFcL[$siI].Length - 2) + ',' + ($siFcAdd -join ',') + '],'; $siFcDone = $true; break } }
    if (-not $siFcDone) { throw 'search-facets.js: the e rows were not found' }
    $siFcNew = ($siFcL -join "`n") -replace '\{n:\d+,ns:', ('{n:' + ($nE + $siAdd.Count) + ',ns:')
    if ([EpochBuild.W]::WriteIfChanged("$Repo\search-facets.js", $siFcNew)) { $NWRITE++ }
    $siFcV = [EpochBuild.W]::Sha1($siFcNew).Substring(0, 10)
    $siSx = [IO.File]::ReadAllText("$Repo\search", $U8); $siSx2 = [regex]::Replace($siSx, "search-facets\.js\?v=[^'`"]*", "search-facets.js?v=$siFcV")
    if ($siSx2 -ne $siSx -and [EpochBuild.W]::WriteIfChanged("$Repo\search", $siSx2)) { $NWRITE++ }
  } else { Say "search-facets.js: made for $($siFcN.Groups[1].Value) rows, the index had ${nE}: facets of the new rows not written (re-run make-home-data)" }
  $nE += $siAdd.Count
}
# every person row's region follows PersonRegion (scripts/entry-regions.tsv, audited 6 Nov 2026), so the /search filters
# agree with the people pages; rows are matched to the index by their order (the facets were made row for row)
$siFcText = [IO.File]::ReadAllText("$Repo\search-facets.js", $U8); $siFcL = $siFcText.Replace("`r`n", "`n").Split("`n"); $siRgFix = 0
for ($siI = 0; $siI -lt $siFcL.Count; $siI++) {
  if (-not $siFcL[$siI].StartsWith('e:[')) { continue }
  $siRows = [regex]::Matches($siFcL[$siI], '\[(-?\d+),(-?\d+),(-?\d+),([01])\]')
  if ($siRows.Count -ne $siRowSlugs.Count) { Say "search-facets.js: $($siRows.Count) rows for $($siRowSlugs.Count) index rows: person regions not refreshed"; break }
  $siParts = New-Object System.Collections.Generic.List[string]
  for ($siJ = 0; $siJ -lt $siRows.Count; $siJ++) {
    $siG = $siRows[$siJ].Groups; $siRi = [int]$siG[3].Value; $siSl = $siRowSlugs[$siJ]
    if ($BY.ContainsKey($siSl) -and $BY[$siSl].type -eq 'person') { $siRg = PersonRegion $BY[$siSl]; $siNr = if ($siRg -and $siFcRI.ContainsKey([string]$siRg)) { $siFcRI[[string]$siRg] } else { -1 }; if ($siNr -ne $siRi) { $siRi = $siNr; $siRgFix++ } }
    # the picture flag follows the entry too (8 Nov 2026: pictures taken off namesake entries)
    $siPf = if ($BY.ContainsKey($siSl)) { if ($BY[$siSl].img) { '1' } else { '0' } } else { $siG[4].Value }; if ($siPf -ne $siG[4].Value) { $siRgFix++ }
    $siParts.Add('[' + $siG[1].Value + ',' + $siG[2].Value + ',' + $siRi + ',' + $siPf + ']')
  }
  if ($siRgFix) {
    $siFcL[$siI] = 'e:[' + ($siParts -join ',') + '],'; $siFcNew = $siFcL -join "`n"
    if ([EpochBuild.W]::WriteIfChanged("$Repo\search-facets.js", $siFcNew)) { $NWRITE++ }
    $siFcV = [EpochBuild.W]::Sha1($siFcNew).Substring(0, 10)
    $siSx = [IO.File]::ReadAllText("$Repo\search", $U8); $siSx2 = [regex]::Replace($siSx, "search-facets\.js\?v=[^'`"]*", "search-facets.js?v=$siFcV")
    if ($siSx2 -ne $siSx -and [EpochBuild.W]::WriteIfChanged("$Repo\search", $siSx2)) { $NWRITE++ }
    Say "search-facets.js: $siRgFix person regions refreshed from PersonRegion"
  }
  break
}
foreach ($siPf in $siPvAdd.Keys) {
  $siPvF = "$Repo\data\enc-preview\$siPf.json"; $siPvT = if (Test-Path $siPvF) { [IO.File]::ReadAllText($siPvF, $U8).TrimEnd() } else { '{}' }
  $siPvT2 = $siPvT.Substring(0, $siPvT.Length - 1) + $(if ($siPvT.Length -gt 2) { ',' } else { '' }) + ($siPvAdd[$siPf] -join ',') + '}'
  if ([EpochBuild.W]::WriteIfChanged($siPvF, $siPvT2)) { $NWRITE++ }
}
if ($siAdd.Count -or $siPvAdd.Count) { Say ("search: {0} entries added to the index, {1} preview cards written" -f $siAdd.Count, (@($siPvAdd.Values | ForEach-Object { $_.Count }) | Measure-Object -Sum).Sum) }
$siText2 = ($siOut -join "`n") + "`n"
if ([EpochBuild.W]::WriteIfChanged("$Repo\search-index.js", $siText2)) { $NWRITE++ }
$SIV = [EpochBuild.W]::Sha1($siText2).Substring(0, 10)
$t = [IO.File]::ReadAllText("$Repo\shared-nav.js", $U8)
$t2 = [regex]::Replace([regex]::Replace($t, "var SEARCH_INDEX_SRC = '/search-index\.js\?v=[^']*';", "var SEARCH_INDEX_SRC = '/search-index.js?v=$SIV';"), "var SEARCH_PAGES_SRC = '/search-pages\.js\?v=[^']*';", "var SEARCH_PAGES_SRC = '/search-pages.js?v=$SGV';")
if ($t2 -ne $t -and [EpochBuild.W]::WriteIfChanged("$Repo\shared-nav.js", $t2)) { $NWRITE++ }
Say ("search-pages.js: {0} rows, {1} years; search-index.js: {2:N0} entries ({3:N0} slugs made from the name), {4:N0} states, {5:N0} KB" -f $sgRows.Count, $YEARLIST.Count, $nE, $nZero, $nS, ($siText2.Length / 1KB))

# ── What's new (/new, whats-new.xml; Nov 2026) ───────────────────────────────────────────────────────────────────────
# The release notes (scripts/whats-new.tsv: date, title, summary, links "label|/path" joined by " ; "; newest first, written
# by hand with each release) and the pages that appeared in the last 30 days: scripts/first-seen.tsv keeps the day each
# page was first built (pages that existed before the file are recorded with no day and never listed as new).
$fsFile = "$PSScriptRoot\first-seen.tsv"; $FSEEN = @{}; $fsSeed = -not (Test-Path $fsFile)
if (-not $fsSeed) { foreach ($l in [IO.File]::ReadAllLines($fsFile, $U8)) { $c = $l -split "`t"; if ($c.Count -ge 2) { $FSEEN[$c[0]] = $c[1] } } }
foreach ($p in $SMNEW.Keys) { if (-not $FSEEN.ContainsKey($p)) { $FSEEN[$p] = $(if ($fsSeed) { '' } else { $TODAY }) } }
[IO.File]::WriteAllLines($fsFile, [string[]]@($FSEEN.Keys | Sort-Object | ForEach-Object { $_ + "`t" + $FSEEN[$_] }), $U8)
$wnNotes = @(); if (Test-Path "$PSScriptRoot\whats-new.tsv") { foreach ($l in [IO.File]::ReadAllLines("$PSScriptRoot\whats-new.tsv", $U8)) { if (-not $l -or $l.StartsWith('#')) { continue }; $c = $l -split "`t"; if ($c.Count -ge 3) { $wnNotes += [pscustomobject]@{ d = $c[0]; t = $c[1]; s = $c[2]; l = $(if ($c.Count -ge 4) { $c[3] } else { '' }); k = $(if ($c.Count -ge 5 -and $c[4].Trim()) { $c[4].Trim() } else { 'feature' }) } } } }
# 17 Nov 2026 (the user: the slightest changes not reported, or only in general terms): a "minor" (content added to or
# improved in what exists) or "fix" note is never shown on its own; each week with any gets one general line instead
function WnWeek([string]$d) { $x = [datetime]::ParseExact($d, 'yyyy-MM-dd', $INV); $x.AddDays(-(([int]$x.DayOfWeek + 6) % 7)).ToString('yyyy-MM-dd') }
$wnCut = ([datetime]::ParseExact($TODAY, 'yyyy-MM-dd', $INV)).AddDays(-30).ToString('yyyy-MM-dd')
$WNSEC = [ordered]@{ '/encyclopedia/' = 'Encyclopedia entries'; '/songs/' = 'Songs'; '/empire/' = 'Profiles'; '/culture/' = 'Profiles'; '/religion/' = 'Profiles'; '/language/' = 'Profiles'; '/movement/' = 'Profiles'; '/government/' = 'Profiles'; '/ideology/' = 'Profiles'; '/work/' = 'Profiles'; '/life/' = 'Profiles'; '/city/' = 'Profiles'; '/battle/' = 'Profiles'; '/fiction/' = 'Profiles'; '/myths/' = 'Profiles'; '/mythology/' = 'Profiles'; '/god/' = 'Profiles'; '/state/' = 'States'; '/years/' = 'Years'; '/teachers/' = "Teachers' Corner"; '/essays/' = 'Essays'; '/paths/' = 'Reading paths'; '/speeches/' = 'Speeches'; '/societies/' = 'Social ladders' }
$wnGrp = [ordered]@{}
foreach ($p in ($FSEEN.Keys | Where-Object { $FSEEN[$_] -and [string]::CompareOrdinal($FSEEN[$_], $wnCut) -ge 0 -and $_ -ne '/new' } | Sort-Object { $FSEEN[$_] } -Descending)) {
  $sec = 'Pages'; foreach ($k in $WNSEC.Keys) { if ($p.StartsWith($k) -and $p.Length -gt $k.Length) { $sec = $WNSEC[$k]; break } }
  if (-not $wnGrp.Contains($sec)) { $wnGrp[$sec] = New-Object Collections.Generic.List[string] }; $wnGrp[$sec].Add($p)
}
function WnTitle([string]$p) {   # a page's own title, from the file just written
  $f = Join-Path $Repo ($p.TrimStart('/') -replace '/', '\'); if ($p.EndsWith('/')) { $f = Join-Path $f 'index' }
  if (-not (Test-Path $f)) { return $p }
  $wt = [IO.File]::ReadAllText($f, $U8); $h = [regex]::Match($wt, '(?s)<h1[^>]*>(.*?)</h1>')   # the page's own heading first: a title carries its subtitle and section
  if ($h.Success) { $h1 = [regex]::Replace($h.Groups[1].Value, '<[^>]+>', '').Trim(); if ($h1) { return [Net.WebUtility]::HtmlDecode($h1) } }
  $m = [regex]::Match($wt, '<title>([^<]*)</title>'); if (-not $m.Success) { return $p }
  [Net.WebUtility]::HtmlDecode($m.Groups[1].Value) -replace '\s+[—–-]\s+(The Epoch Institute|Encyclopedia|States|Songs in History|Year by Year)$', '' -replace '\s+[—–-]\s+(The Epoch Institute|Encyclopedia|States|Songs in History)$', ''
}
function WnDate([string]$d) { ([datetime]::ParseExact($d, 'yyyy-MM-dd', $INV)).ToString('d MMMM yyyy', $INV) }
$crumb = Crumbs @(@('Home', '/'), @("What's new", $null))
$wb = New-Object Text.StringBuilder(30000)
[void]$wb.Append('<main id="main" class="wn-page ref-page">' + "`n<div class=`"wn-wrap`">`n" + $crumb[0] + "`n")
[void]$wb.Append('<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">What&#8217;s new</h1><p class="ref-lede">What the Institute has added, newest first, and how many pages appeared in the last 30 days. Follow it with the <a href="/whats-new.xml">feed</a>.</p></header>' + "`n")
if ($wnNotes.Count) {
  [void]$wb.Append('<section class="wn-notes" aria-labelledby="wn-notes-t"><h2 class="ref-sec-title" id="wn-notes-t">Release notes</h2><ol class="wn-list">')
  $wnSmall = @{}; foreach ($n in @()) { if ($n.k -ne 'feature') { $wnWk = WnWeek $n.d; if (-not $wnSmall.ContainsKey($wnWk)) { $wnSmall[$wnWk] = @{} }; $wnSmall[$wnWk][$n.k] = 1 } }
  $wnDone = @{}; $wnCur = ''
  # the week's one general line stands after that week's features (when the list moves on to an older week, and at the end)
  function WnSmallLine([string]$wk) {
    if (-not $wk -or -not $wnSmall.ContainsKey($wk) -or $wnDone.ContainsKey($wk)) { return '' }; $wnDone[$wk] = 1
    $pp = @(); if ($wnSmall[$wk].ContainsKey('minor')) { $pp += 'content additions and improvements across the site' }; if ($wnSmall[$wk].ContainsKey('fix')) { $pp += 'corrections and bug fixes' }
    $tx = ($pp -join '; '); $tx = $tx.Substring(0, 1).ToUpper() + $tx.Substring(1) + '.'
    '<li class="wn-note wn-small"><p class="wn-d">Week of <time datetime="' + $wk + '">' + (WnDate $wk) + '</time></p><h3 class="wn-t">Smaller changes</h3><p class="wn-s">' + (Hx $tx) + '</p></li>'
  }
  foreach ($n in $wnNotes) {
    $wnWk = WnWeek $n.d; if ($wnCur -and $wnWk -lt $wnCur) { [void]$wb.Append((WnSmallLine $wnCur)) }; if (-not $wnCur -or $wnWk -lt $wnCur) { $wnCur = $wnWk }
    if ($n.k -ne 'feature') { continue }
    $lk = @(($n.l -split ' ; ') | Where-Object { $_ -match '\|' } | ForEach-Object { $q = $_ -split '\|', 2; '<a href="' + (Hx $q[1].Trim()) + '">' + (Hx $q[0].Trim()) + '</a>' })
    [void]$wb.Append('<li class="wn-note"><p class="wn-d"><time datetime="' + $n.d + '">' + (WnDate $n.d) + '</time></p><h3 class="wn-t">' + (Hx $n.t) + '</h3>' + $(if ($n.s) { '<p class="wn-s">' + (Hx $n.s) + '</p>' } else { '' }) + $(if ($lk.Count) { '<p class="wn-links">' + ($lk -join ' ') + '</p>' } else { '' }) + '</li>')
  }
  [void]$wb.Append((WnSmallLine $wnCur))
  foreach ($wnWk2 in @($wnSmall.Keys | Sort-Object -Descending)) { [void]$wb.Append((WnSmallLine $wnWk2)) }   # a week left out by notes out of order
  [void]$wb.Append("</ol></section>`n")
}
$wnTotal = 0; foreach ($g in $wnGrp.Values) { $wnTotal += $g.Count }
[void]$wb.Append('<section class="wn-pages" aria-labelledby="wn-pages-t"><h2 class="ref-sec-title" id="wn-pages-t">New pages in the last 30 days <span class="n">' + $wnTotal.ToString('N0', $INV) + '</span></h2>')
if (-not $wnTotal) { [void]$wb.Append('<p>The list starts with the next pages to appear: the Institute began keeping the day each page first appeared on ' + (WnDate '2026-11-02') + '.</p>') }
# counts by section only (17 Nov 2026: single new pages are not announced one by one)
if ($wnTotal) { [void]$wb.Append('<ul class="wn-counts">' + (($wnGrp.Keys | ForEach-Object { '<li><span class="n">' + $wnGrp[$_].Count.ToString('N0', $INV) + '</span> ' + (Hx $_) + '</li>' }) -join '') + '</ul>') }
[void]$wb.Append("</section>`n</div>`n</main>`n")
$wnDesc = 'What is new at The Epoch Institute: the profiles, entries, songs, pages and games added, newest first, and the pages of the last 30 days.'
Emit '/new' (Page @{ title = "What's New — The Epoch Institute"; desc = $wnDesc; path = '/new'; type = 'website'; img = (Poster 'default'); imgW = 1200; imgH = 630; ld = ($crumb[1] + ',{"@type":"WebPage","name":"What' + "'" + 's new","description":' + (Js $wnDesc) + ',"url":' + (Js "$SITE/new") + '}'); nav = 'new'; body = $wb.ToString() })
# whats-new.xml: the release notes as a feed (guid = the date and title)
$wx = New-Object Text.StringBuilder
[void]$wx.Append('<?xml version="1.0" encoding="UTF-8"?>' + "`n" + '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">' + "`n  <channel>`n    <title>The Epoch Institute — What's new</title>`n    <link>$SITE/new</link>`n    <description>What the Institute has added.</description>`n    <language>en-gb</language>`n    <atom:link href=`"$SITE/whats-new.xml`" rel=`"self`" type=`"application/rss+xml`"/>`n")
foreach ($n in $wnNotes) {
  if ($n.k -ne 'feature') { continue }   # the feed carries the features only
  $first = @(($n.l -split ' ; ') | Where-Object { $_ -match '\|' } | ForEach-Object { ($_ -split '\|', 2)[1].Trim() })
  $lnk = if ($first.Count) { $SITE + $first[0] } else { "$SITE/new" }
  $pub = ([datetime]::ParseExact($n.d, 'yyyy-MM-dd', $INV)).ToString('ddd, dd MMM yyyy 08:00:00 +0000', $INV)
  [void]$wx.Append("    <item><title>" + (Hx $n.t) + "</title><link>" + (Hx $lnk) + "</link><guid isPermaLink=`"false`">" + (Hx ($n.d + ' ' + $n.t)) + "</guid><pubDate>$pub</pubDate>" + $(if ($n.s) { "<description>" + (Hx $n.s) + "</description>" } else { "" }) + "</item>`n")
}
[void]$wx.Append("  </channel>`n</rss>`n")
if ([EpochBuild.W]::WriteIfChanged("$Repo\whats-new.xml", $wx.ToString())) { $NWRITE++ }
Say ("what's new: {0} release notes, {1} new pages in 30 days" -f $wnNotes.Count, $wnTotal)

# History Now (Nov 2026): the hand page /now and data/now.json (the round anniversaries of the next 400 days from data/days
# and day-people.tsv, the newest release notes), written by scripts/tools/make-now.js; the headlines are not a build's:
# .github/workflows/news.yml writes /feeds/news.json twice a day.
foreach ($nwL in (& $songExe "$PSScriptRoot\tools\make-now.js")) { Say $nwL }
if ($LASTEXITCODE) { throw 'History Now: scripts/tools/make-now.js failed (above)' }
# Borders on the atlas (10 Dec 2026): maps/borders/ from Cliopatria (kept outside the repository, see
# scripts/borders/SOURCE.md) and scripts/borders-match.tsv; it also stamps the index's ?v= into /atlas. Without the
# source file the committed borders stay as they are.
if (Test-Path "$env:LOCALAPPDATA\epoch-tools\cliopatria\cliopatria.geojson") {
  foreach ($bdL in (& $songExe --max-old-space-size=6144 "$PSScriptRoot\borders\make-borders.js")) { Say $bdL }
  if ($LASTEXITCODE) { throw 'Borders: scripts/borders/make-borders.js failed (above)' }
} else { Say 'Borders: no Cliopatria source here; maps/borders/ kept as committed' }
# the century maps' border pictures (maps/globes/b<year>.svg) and scripts/border-globes.tsv, from maps/borders/
foreach ($bgL in (& $songExe "$PSScriptRoot\tools\make-border-globes.js")) { Say $bgL }
if ($LASTEXITCODE) { throw 'Border globes: scripts/tools/make-border-globes.js failed (above)' }
# Born Where? (a mode of Globe Hunt): born-data.js from people-data.js and scripts/entry-places.tsv
foreach ($bwL in (& $songExe "$PSScriptRoot\tools\make-born-game.js")) { Say $bwL }
if ($LASTEXITCODE) { throw 'Born Where?: scripts/tools/make-born-game.js failed (above)' }
# Discover (/discover): history in pictures, data/discover.json and the hand page, written by scripts/tools/make-discover.js
foreach ($dcL in (& $songExe "$PSScriptRoot\tools\make-discover.js")) { Say $dcL }
if ($LASTEXITCODE) { throw 'Discover: scripts/tools/make-discover.js failed (above)' }
# Faiths Side by Side (/religions): every religion's facts in one table, written by scripts/tools/make-religions.js
foreach ($rlL in (& $songExe "$PSScriptRoot\tools\make-religions.js")) { Say $rlL }
if ($LASTEXITCODE) { throw 'Faiths Side by Side: scripts/tools/make-religions.js failed (above)' }

# The Language Research Prize 2027 (/language-research-prize, and /language-research-prize-rules once its text exists): scripts/tools/make-prize.js, from the
# owner's text in scripts/prize/ and /privacy's head
foreach ($pzL in (& $songExe "$PSScriptRoot\tools\make-prize.js")) { Say $pzL }
if ($LASTEXITCODE) { throw 'Language Research Prize: scripts/tools/make-prize.js failed (above)' }

# Today at the Institute (/today): the day's things in one place, written by scripts/tools/make-today.js
foreach ($tdL in (& $songExe "$PSScriptRoot\tools\make-today.js")) { Say $tdL }
if ($LASTEXITCODE) { throw 'Today: scripts/tools/make-today.js failed (above)' }

# The index page of each kind of profile (/city/, /battle/, /life/ ...) and the hub page of each subject of the menus
# (/explore/people ...), 24 Nov 2026: scripts/tools/make-kind-indexes.js and make-explore.js, from the built /encyclopedia/wars
# and /research, so they run after both.
foreach ($kiL in (& $songExe "$PSScriptRoot\tools\make-kind-indexes.js")) { Say $kiL }
if ($LASTEXITCODE) { throw 'Kind index pages: scripts/tools/make-kind-indexes.js failed (above)' }
# Mythology (Dec 2026): /mythology/ (the traditions by region) and /god/ (every god, A to Z, with rank buttons)
foreach ($kiL in (& $songExe "$PSScriptRoot\tools\make-mythology-indexes.js")) { Say $kiL }
if ($LASTEXITCODE) { throw 'Mythology index pages: scripts/tools/make-mythology-indexes.js failed (above)' }
foreach ($kiL in (& $songExe "$PSScriptRoot\tools\make-explore.js")) { Say $kiL }
if ($LASTEXITCODE) { throw 'Subject hub pages: scripts/tools/make-explore.js failed (above)' }
# the picture credits (/credits/, 6 Dec 2026): no page credits its pictures under them; these pages list every one
foreach ($kiL in (& $songExe "$PSScriptRoot\tools\make-credits.js")) { Say $kiL }
if ($LASTEXITCODE) { throw 'Picture credits: scripts/tools/make-credits.js failed (above)' }
# Worlds of History (/worlds/, Dec 2026): one page per civilisation, people or power, from scripts/worlds.tsv
foreach ($kiL in (& $songExe "$PSScriptRoot\tools\make-worlds.js")) { Say $kiL }
if ($LASTEXITCODE) { throw 'Worlds of History: scripts/tools/make-worlds.js failed (above)' }

# sitemaps: hand-written pages and profiles too (lastmod from their content)
foreach ($p in @('/', '/discover', '/about', '/research', '/explore/people', '/explore/places', '/explore/events', '/explore/ideas', '/explore/play', '/worlds/', '/empire/', '/religion/', '/language/', '/culture/', '/movement/', '/government/', '/ideology/', '/work/', '/life/', '/city/', '/battle/', '/fiction/', '/myths/', '/mythology/', '/god/', '/research-series', '/profiles', '/community', '/contributors', '/dataset', '/explorer', '/connections', '/atlas', '/quiz', '/contact', '/start', '/games', '/kids', '/timeline', '/write', '/faiths', '/flashcards', '/race', '/inventions', '/governance', '/compare', '/religions', '/journeys', '/privacy', '/terms', '/method', '/corrections', '/findings', '/support', '/advent', '/now', '/language-research-prize', '/encyclopedia/', '/state/', '/today-in-history/')) {
  $file = if ($p -eq '/') { "$Repo\index" } elseif ($p.EndsWith('/')) { Join-Path $Repo ($p.Trim('/') + '\index') } else { Join-Path $Repo $p.TrimStart('/') }
  [void](Stamp $p ([IO.File]::ReadAllText($file, $U8)))
}
# the world pages (/worlds/<slug>, Dec 2026), written by make-worlds.js above
foreach ($wf in (Get-ChildItem "$Repo\worlds" -File | Where-Object { $_.Name -ne 'index' -and $_.Name -ne '.htaccess' } | Sort-Object Name)) { [void](Stamp ('/worlds/' + $wf.Name) ([IO.File]::ReadAllText($wf.FullName, $U8))) }
$PROF = @(); foreach ($dir in 'empire', 'religion', 'language', 'culture', 'movement', 'government', 'ideology', 'work', 'life', 'city', 'battle', 'fiction', 'myths', 'mythology', 'god') { foreach ($f in Get-ChildItem "$Repo\$dir" -File -ErrorAction SilentlyContinue | Where-Object { -not $_.Extension -and $_.Name -ne 'index' }) { $p = "/$dir/" + $f.Name; [void](Stamp $p ([IO.File]::ReadAllText($f.FullName, $U8))); $PROF += $p } }
function UrlXml([string]$p, [string]$imgPath) {
  '<url><loc>' + (Hx ($SITE + $p)) + '</loc><lastmod>' + $SMNEW[$p][1] + '</lastmod>' + $(if ($imgPath) { '<image:image><image:loc>' + (Hx ($SITE + $imgPath)) + '</image:loc></image:image>' } else { '' }) + '</url>'
}
function WriteSitemap([string]$name, $urls) {
  $x = '<?xml version="1.0" encoding="UTF-8"?>' + "`n" + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' + "`n" + ($urls -join "`n") + "`n</urlset>`n"
  if ([EpochBuild.W]::WriteIfChanged("$Repo\sitemaps\$name", $x)) { $script:NWRITE++ }
}
function SitemapOf([string]$p) {
  if ($p -like '/empire/*' -or $p -like '/religion/*' -or $p -like '/language/*' -or $p -like '/culture/*' -or $p -like '/government/*' -or $p -like '/movement/*' -or $p -like '/ideology/*' -or $p -like '/work/*' -or $p -like '/life/*' -or $p -like '/city/*' -or $p -like '/battle/*' -or $p -like '/fiction/*' -or $p -like '/myths/*' -or $p -like '/mythology/*' -or $p -like '/god/*') { return 'profiles' }
  if ($p -like '/encyclopedia/browse/*' -or $p -like '/encyclopedia/conflicts/*' -or $p -eq '/encyclopedia/' -or $p -eq '/encyclopedia/glossary' -or $p -eq '/encyclopedia/dynasties' -or $p -eq '/encyclopedia/wars') { return 'pages' }
  if ($p -like '/encyclopedia/*') { return 'encyclopedia' }
  if ($p -like '/state/browse/*' -or $p -eq '/state/') { return 'pages' }
  if ($p -like '/state/*') { return 'states' }
  if ($p -like '/years/?*') { return 'years' }
  return 'pages'
}
$IMGOF = @{}
foreach ($e in $ENT) { if ($e.img) { $IMGOF['/encyclopedia/' + $e.slug] = $e.img } }
foreach ($p in $PROF) { $og = '/images/og/' + $p.Substring($p.LastIndexOf('/') + 1) + '.jpg'; if (Test-Path (Join-Path $Repo ($og.TrimStart('/') -replace '/', '\'))) { $IMGOF[$p] = $og } }
foreach ($ey in $ESSAYS) { if ($ey.pic) { $IMGOF['/essays/' + $ey.slug] = $ey.pic } }
foreach ($so in $SOCS) { $og = Poster ('society-' + $so.slug); if ($og) { $IMGOF['/societies/' + $so.slug] = $og } elseif ($so.pic -and $so.pic.img) { $IMGOF['/societies/' + $so.slug] = $so.pic.img } }
foreach ($sg in $SONGS) { $og = Poster ('song-' + [string]$sg['slug']); if ($og) { $IMGOF['/songs/' + [string]$sg['slug']] = $og } }
if (Test-Path "$Repo\images\og\page-prize.jpg") { $IMGOF['/language-research-prize'] = '/images/og/page-prize.jpg' }
# the posters of the country, century, day, path and speech pages (1200 px, with their maps and pictures) in the image
# sitemap too (Nov 2026: Google Images had no image of these pages)
foreach ($p in @($SMNEW.Keys)) {
  $pk = $null
  if ($p -match '^/countries/([a-z0-9-]+)$') { $pk = 'country-' + $Matches[1] } elseif ($p -match '^/centuries/([a-z0-9-]+)$') { $pk = 'century-' + $Matches[1] }
  elseif ($p -match '^/today-in-history/([a-z]+-\d+)$') { $pk = 'day-' + $Matches[1] } elseif ($p -match '^/today-in-history/([a-z]+)$') { $pk = 'month-' + $Matches[1] } elseif ($p -match '^/essays/([a-z0-9-]+)$') { $pk = 'essay-' + $Matches[1] } elseif ($p -match '^/paths/([a-z0-9-]+)$') { $pk = 'path-' + $Matches[1] }
  elseif ($p -match '^/speeches/([a-z0-9-]+)$') { $pk = 'speech-' + $Matches[1] }
  if ($pk -and -not $IMGOF.ContainsKey($p)) { $og = Poster $pk; if ($og) { $IMGOF[$p] = $og } }
}
foreach ($kv in $STX.GetEnumerator()) { $im = [string]$kv.Value['img']; if ($im -and (Test-Path (Join-Path $Repo ($im.TrimStart('/') -replace '/', '\')))) { $IMGOF['/state/' + $kv.Key] = $im } }
$SMG = [ordered]@{ pages = New-Object System.Collections.Generic.List[string]; profiles = New-Object System.Collections.Generic.List[string]; encyclopedia = New-Object System.Collections.Generic.List[string]; states = New-Object System.Collections.Generic.List[string]; years = New-Object System.Collections.Generic.List[string] }
$LATEST = @{}
foreach ($p in ($SMNEW.Keys | Sort-Object)) {
  if ($NOIDX.ContainsKey($p)) { continue }   # a page marked noindex is offered to no search engine
  $grp = SitemapOf $p; $SMG[$grp].Add((UrlXml $p $IMGOF[$p]))
  if (-not $LATEST.ContainsKey($grp) -or [string]::CompareOrdinal($SMNEW[$p][1], $LATEST[$grp]) -gt 0) { $LATEST[$grp] = $SMNEW[$p][1] }
}
# A sitemap may hold 50,000 addresses, and a file over the limit is refused whole (30 Dec 2026: the encyclopedia's stood
# at 44,769). A group is written in parts of at most $SMPART: <group>.xml, <group>-2.xml, <group>-3.xml ... The first
# part keeps the group's old name, so no file Google already reads goes stale; a part no longer needed is deleted.
$SMPART = 20000; $SMFILES = New-Object System.Collections.Generic.List[string]
foreach ($grp in $SMG.Keys) {
  $smUrls = $SMG[$grp]; $smN = [Math]::Max(1, [int][Math]::Ceiling($smUrls.Count / $SMPART))
  for ($smI = 0; $smI -lt $smN; $smI++) {
    $smName = if ($smI) { "$grp-$($smI + 1)" } else { $grp }
    WriteSitemap "$smName.xml" $smUrls.GetRange($smI * $SMPART, [Math]::Min($SMPART, $smUrls.Count - $smI * $SMPART))
    $SMFILES.Add($smName); $LATEST[$smName] = $LATEST[$grp]
  }
}
foreach ($smOld in Get-ChildItem "$Repo\sitemaps" -Filter *.xml) { if (-not $SMFILES.Contains($smOld.BaseName)) { Remove-Item $smOld.FullName; Say "sitemaps: removed $($smOld.Name), no longer a part" } }
$idx = '<?xml version="1.0" encoding="UTF-8"?>' + "`n" + '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "`n" +
  (($SMFILES | ForEach-Object { '<sitemap><loc>' + $SITE + '/sitemaps/' + $_ + '.xml</loc><lastmod>' + $LATEST[$_] + '</lastmod></sitemap>' }) -join "`n") + "`n</sitemapindex>`n"
if ([EpochBuild.W]::WriteIfChanged("$Repo\sitemap.xml", $idx)) { $NWRITE++ }
[IO.File]::WriteAllLines($stateFile, [string[]]@($SMNEW.Keys | Sort-Object | ForEach-Object { $_ + "`t" + $SMNEW[$_][0] + "`t" + $SMNEW[$_][1] }), $U8)
# pages whose content changed in this build, for scripts/ping-indexnow.ps1 (run it after deploying)
$chg = New-Object System.Collections.Generic.List[string]
foreach ($p in ($CHANGED.Keys | Sort-Object)) { $chg.Add($SITE + $p) }
[IO.File]::WriteAllLines("$PSScriptRoot\changed-urls.txt", $chg, $U8)
# the stylesheets cut from shared.css for each kind of page (css/), now that every page is written
$NODE = (Get-Command node -ErrorAction SilentlyContinue).Source; if (-not $NODE) { $NODE = "$env:LOCALAPPDATA\epoch-tools\node\node.exe" }
if (Test-Path $NODE) { foreach ($l in (& $NODE --max-old-space-size=6000 "$PSScriptRoot\split-css.js")) { Say "css: $l" }; if ($LASTEXITCODE) { throw 'split-css.js failed' } }
else { Write-Warning 'node not found: run  node scripts/split-css.js  before deploying, or css/ stays as it was' }
Say "done: $NWRITE files written, $nDel stale pages deleted, $($SMNEW.Count) URLs in the sitemaps, $($chg.Count) changed URLs"

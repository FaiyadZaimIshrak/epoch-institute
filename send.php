<?php
// send.php: the site's forms into the Institute's own mailboxes (research@, outreach@ and info@, on this same server).
// GET is a health check; POST is one message (multipart or url-encoded), routed by its `kind` (and /contact's `topic`):
// the recipient never comes from the request. Answers JSON to the pages' scripts (Accept: application/json), else a
// small page (the /contact form without JavaScript). A copy of every message is kept for 30 days in a private folder
// outside the website, and newsletter sign-ups are listed there too: see docs/MAIL.md. PHP 7.4 or later.
// The two forms of the Language Research Prize 2027 (/language-research-prize) are kinds of their own (prize-register, prize-paper): open
// only in their days, one entry to an email address, a proof of age that exists only in the mail, a fixed note to the
// entrant, and limits counted apart from the other forms'. scripts/tests/prize-mail.js runs them under local PHP.
declare(strict_types=1);
ini_set('display_errors', '0');   // a warning printed into the answer would break the pages' JSON

const SITE = 'https://the-epoch-institute.org';
const DOMAIN = 'the-epoch-institute.org';
// what goes where: [mailbox, the subject's first words]
const ROUTES = [
  'contact:correction' => ['research', 'Correction'],
  'contact:suggest'    => ['research', 'Suggestion'],
  'contact:write'      => ['research', 'Writing for the Institute'],
  'contact:data'       => ['research', 'Data and images'],
  'contact:press'      => ['outreach', 'Press and partnerships'],
  'contact:other'      => ['info', 'Message'],
  'article'            => ['research', 'Article submission'],
  'opinion'            => ['info', 'Opinion for the Community page'],
  'application'        => ['research', 'Application to contribute'],
  'newsletter'         => ['info', 'Newsletter sign-up'],
  'prize-register'     => ['research', 'Language Research Prize: registration'],
  'prize-paper'        => ['research', 'Language Research Prize: paper'],
];
// the fields of each form: name => [label, required, longest (characters), several lines]
const FIELDS = [
  'contact'     => ['name' => ['Name', true, 100, false], 'email' => ['Email', true, 254, false], 'page' => ['Page', false, 300, false],
                    'message' => ['Message', true, 10000, true]],
  'article'     => ['name' => ['Name', true, 100, false], 'email' => ['Email', true, 254, false], 'profession' => ['Profession', true, 100, false],
                    'affiliation' => ['Institute or organisation', false, 200, false], 'title' => ['Title', true, 300, false],
                    'article' => ['Article', false, 200000, true]],
  'opinion'     => ['name' => ['Name', true, 100, false], 'opinion' => ['Opinion', true, 5000, true]],
  'application' => ['name' => ['Name', true, 100, false], 'email' => ['Email', true, 254, false], 'role' => ['Role or title', true, 200, false],
                    'region' => ['Country or region', true, 200, false], 'interests' => ['Research interests', true, 2000, true],
                    'message' => ['Why they would like to contribute', false, 5000, true]],
  'newsletter'  => ['email' => ['Email', true, 254, false], 'source' => ['Signed up on', false, 60, false]],
  // the Language Research Prize 2027 (/language-research-prize): the declaration and the guardian's fields are checked further down
  'prize-register' => ['name' => ['Full name', true, 100, false], 'email' => ['Email', true, 254, false], 'country' => ['Country', true, 100, false],
                    'category' => ['Category', true, 20, false], 'track' => ['Track', true, 20, false], 'title' => ['Paper title', true, 300, false],
                    'school' => ['School or university', false, 200, false], 'declaration' => ['Declaration that the work is their own', false, 5, false],
                    'guardian_name' => ['Parent or guardian', false, 100, false], 'guardian_email' => ['Email of the parent or guardian', false, 254, false],
                    'guardian_consent' => ['Consent of the parent or guardian', false, 5, false], 'abstract' => ['Abstract', true, 6000, true]],
  'prize-paper' => ['email' => ['Email used to register', true, 254, false], 'title' => ['Paper title', true, 300, false],
                    'category' => ['Category', true, 20, false], 'track' => ['Track', true, 20, false],
                    'declaration' => ['Declaration that the work is their own', false, 5, false]],
];
// ── The Language Research Prize 2027 (docs/MAIL.md) ───────────────────────────────────────────────────────────────────
// each form's first and last day (UTC), and what is said before and after
const PRIZE = [
  'prize-register' => ['2027-01-05', '2027-01-20', 'Registration opens on 5 January 2027.', 'Registration closed on 20 January 2027.'],
  'prize-paper'    => ['2027-01-21', '2027-02-10', 'The paper form opens on 21 January 2027.', 'Papers were due on 10 February 2027; the form has closed.'],
];
const PRIZE_CATS = ['open' => 'Open', 'young' => 'Young Scholars'];
const PRIZE_TRACKS = ['change' => 'How languages change', 'bangla' => 'Bangla and the languages of Bangladesh', 'culture' => 'Language and culture',
  'oral' => 'Oral tradition, folklore and literature', 'contact' => 'Languages in contact', 'endangered' => 'Endangered languages',
  'identity' => 'Language, identity and power', 'scripts' => 'Scripts and writing'];
const PRIZE_LIMITS = [[600, 20], [86400, 60]];   // one sender (a school shares one address): 20 in 10 minutes, 60 in a day
const PRIZE_DAY_TOTAL = 2000;                    // every prize message together, in a day (UTC); the other forms keep DAY_TOTAL
const PRIZE_KEEP_UNTIL = '2027-05-31';           // the private list of registrations is deleted after this day
const PRIZE_PAGE = SITE . '/language-research-prize';
const MAX_ID = 5 * 1024 * 1024;                  // the proof of age (a photograph is made smaller in the browser first)
const ID_TYPES = ['jpg' => ['image/jpeg', "\xFF\xD8\xFF"], 'jpeg' => ['image/jpeg', "\xFF\xD8\xFF"], 'png' => ['image/png', "\x89PNG"], 'pdf' => ['application/pdf', '%PDF']];
const PAPER_TYPES = ['docx' => ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', "PK\x03\x04"], 'pdf' => ['application/pdf', '%PDF']];
const MAX_FILE = 10 * 1024 * 1024;   // an article's file, and a paper's
const FILE_TYPES = [   // extension => [type, its first bytes ('' = UTF-8 text)]
  'docx' => ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', "PK\x03\x04"],
  'odt'  => ['application/vnd.oasis.opendocument.text', "PK\x03\x04"],
  'doc'  => ['application/msword', "\xD0\xCF\x11\xE0"],
  'rtf'  => ['application/rtf', '{\\rtf'],
  'pdf'  => ['application/pdf', '%PDF'],
  'txt'  => ['text/plain; charset=UTF-8', ''],
];
const KEEP_DAYS = 30;                       // the private copies
const LIMITS = [[600, 5], [86400, 30]];     // one sender: at most 5 messages in 10 minutes and 30 in a day
const DAY_TOTAL = 300;                      // everyone together, in a day (UTC)

// EPOCH_MAIL_TEST (set only by the local test server, never by a request): the messages are written as .eml files
// into that folder instead of being mailed, and the private folder is its "private" subfolder
$TEST = (string) getenv('EPOCH_MAIL_TEST');
$JSON = stripos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

// ── Answers ─────────────────────────────────────────────────────────────────────────────────────────────────────────
function h(string $s): string { return htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); }

// $EXTRA: more for a good answer's JSON (a prize entry's reference); $THANKS: the words of the thank-you page instead
$EXTRA = []; $THANKS = '';
function done(int $status, string $error = ''): void {
  global $JSON, $EXTRA, $THANKS;
  http_response_code($status);
  if ($JSON) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($error === '' ? ['ok' => true] + $EXTRA : ['ok' => false, 'error' => $error], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
  }
  // the /contact form sent without JavaScript: a page of its own, with the way back
  $ref = $_SERVER['HTTP_REFERER'] ?? '';
  $back = strpos($ref, SITE . '/') === 0 ? substr($ref, strlen(SITE)) : '/contact';
  [$title, $text] = $error === '' ? ['Thank you', $THANKS !== '' ? $THANKS : 'Your message is with the Institute. We will reply by email.'] : ['Not sent', $error];
  header('Content-Type: text/html; charset=utf-8');
  echo '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' .
    '<meta name="robots" content="noindex"><title>' . h($title) . ' — The Epoch Institute</title><style>' .
    'body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;box-sizing:border-box;background:#f4efe4;color:#2b2416;font:18px/1.6 Georgia,serif}' .
    '@media (prefers-color-scheme:dark){body{background:#0b0c10;color:#e8e2d2}a{color:#d4b469}}main{max-width:560px}' .
    'h1{font-weight:normal;font-size:30px;margin:0 0 12px}a{color:#7a5c14}</style></head><body><main><h1>' . h($title) . '</h1><p>' . h($text) .
    '</p><p><a href="' . h($back) . '">&larr; Back</a> &middot; <a href="/">The Epoch Institute</a></p></main></body></html>';
  exit;
}

// ── The private folder: outside the website if the host allows, else a closed folder inside it ─────────────────────
function ensure_dir(string $d): bool { return (@is_dir($d) || @mkdir($d, 0700, true)) && @is_writable($d); }

function private_dir(): array {
  global $TEST;
  if ($TEST !== '') { $d = $TEST . '/private'; return [ensure_dir($d) ? $d : '', 'test']; }
  $home = dirname(__DIR__) . '/epoch-mail';
  if (ensure_dir($home)) return [$home, 'home'];
  $site = __DIR__ . '/.epoch-mail';
  if (ensure_dir($site)) {
    if (!is_file($site . '/.htaccess')) @file_put_contents($site . '/.htaccess', "Require all denied\n");
    return [$site, 'site'];
  }
  return ['', 'none'];
}

function ini_bytes(string $v): int {
  $v = trim($v); $n = (int) $v;
  switch (strtolower(substr($v, -1))) { case 'g': return $n * 1073741824; case 'm': return $n * 1048576; case 'k': return $n * 1024; }
  return $n;
}

// ── Senders: rate limits (by address, hashed with a salt kept in the private folder) ─────────────────────────────────
// Behind Cloudflare the reader's address comes in CF-Connecting-IP. It is believed only when the request itself comes
// from Cloudflare (its published ranges, cloudflare.com/ips-v4 and ips-v6, read 13 Nov 2026): the host also answers
// directly, where anyone could send the header with a new address each time and never meet a limit.
const CF_RANGES = ['173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18', '108.162.192.0/18', '190.93.240.0/20',
  '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13', '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
  '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32'];
function ip_in(string $ip, string $cidr): bool {
  [$net, $bits] = explode('/', $cidr); $a = @inet_pton($ip); $b = @inet_pton($net); $bits = (int) $bits;
  if ($a === false || $b === false || strlen($a) !== strlen($b)) return false;
  $full = intdiv($bits, 8); $rest = $bits % 8;
  if ($full && substr($a, 0, $full) !== substr($b, 0, $full)) return false;
  if (!$rest) return true;
  $mask = (0xff << (8 - $rest)) & 0xff;
  return (ord($a[$full]) & $mask) === (ord($b[$full]) & $mask);
}
function client_ip(): string {
  $peer = (string) ($_SERVER['REMOTE_ADDR'] ?? ''); $cf = trim((string) ($_SERVER['HTTP_CF_CONNECTING_IP'] ?? ''));
  if ($cf !== '' && @inet_pton($cf) !== false) { foreach (CF_RANGES as $r) { if (ip_in($peer, $r)) return $cf; } }
  return $peer;
}
// a cell of subscribers.csv never starts a formula when the list is opened in a spreadsheet
function csv_cell(string $s): string { return preg_match('/^[=+\-@\t\r]/', $s) ? "'" . $s : $s; }

function salt(string $dir): string {
  $f = $dir . '/salt';
  $s = is_file($f) ? trim((string) file_get_contents($f)) : '';
  if ($s === '') { $s = bin2hex(random_bytes(16)); @file_put_contents($f, $s); }
  return $s;
}

// counts this message against the limits; false when one is reached. The prize forms have limits and counts of their
// own ($tag 'prize-'), so a deadline day there never closes the other forms, nor they it.
function rate_ok(string $dir, array $limits = LIMITS, int $dayTotal = DAY_TOTAL, string $tag = ''): bool {
  $now = time();
  if (!ensure_dir($dir . '/rate')) return true;   // no store: never block a reader for it
  $h = @fopen($dir . '/rate/' . $tag . substr(hash('sha256', salt($dir) . client_ip()), 0, 24) . '.json', 'c+');
  if (!$h) return true;
  flock($h, LOCK_EX);
  $t = json_decode((string) stream_get_contents($h), true);
  $t = array_values(array_filter(is_array($t) ? $t : [], function ($x) use ($now) { return is_int($x) && $x > $now - 86400; }));
  $ok = true;
  foreach ($limits as [$span, $max]) {
    $n = 0; foreach ($t as $x) { if ($x > $now - $span) $n++; }
    if ($n >= $max) $ok = false;
  }
  if ($ok) { $t[] = $now; ftruncate($h, 0); rewind($h); fwrite($h, (string) json_encode($t)); fflush($h); }
  flock($h, LOCK_UN); fclose($h);
  if (!$ok) return false;
  $g = @fopen($dir . '/rate/' . $tag . 'total-' . gmdate('Ymd') . '.txt', 'c+');
  if (!$g) return true;
  flock($g, LOCK_EX);
  $n = (int) stream_get_contents($g);
  if ($n < $dayTotal) { ftruncate($g, 0); rewind($g); fwrite($g, (string) ($n + 1)); fflush($g); }
  flock($g, LOCK_UN); fclose($g);
  return $n < $dayTotal;
}

// copies older than KEEP_DAYS and rate records older than a day go; so do the prize's lists once their day has passed
function prune(string $dir): void {
  $cut = time() - KEEP_DAYS * 86400;
  foreach (glob($dir . '/inbox/*/*') ?: [] as $f) { if (is_file($f) && filemtime($f) < $cut) @unlink($f); }
  foreach (glob($dir . '/inbox/*', GLOB_ONLYDIR) ?: [] as $d) @rmdir($d);   // only an empty one goes
  foreach (glob($dir . '/rate/*') ?: [] as $f) { if (is_file($f) && filemtime($f) < time() - 2 * 86400) @unlink($f); }
  if (prize_day() > PRIZE_KEEP_UNTIL) { foreach (glob($dir . '/prize/*') ?: [] as $f) { if (is_file($f)) @unlink($f); } @rmdir($dir . '/prize'); }
}

// ── The Language Research Prize: its day, its private lists, the note to the entrant ─────────────────────────────────
// today (UTC). Only the local test server may name another day (the field _prizeday, or EPOCH_PRIZE_DAY).
function prize_day(): string {
  global $TEST;
  if ($TEST !== '') {
    foreach ([field('_prizeday'), (string) getenv('EPOCH_PRIZE_DAY')] as $d) { if (preg_match('/^\d{4}-\d\d-\d\d$/', $d)) return $d; }
  }
  return gmdate('Y-m-d');
}
// prize/registrations.tsv: reference, email (lower case), category, track, when. Nothing else of an entry is kept here.
function prize_find(string $dir, string $email): ?array {
  $f = $dir . '/prize/registrations.tsv';
  if ($dir === '' || !is_file($f)) return null;
  $email = strtolower($email);
  foreach (file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $l) { $p = explode("\t", $l); if (($p[1] ?? '') === $email) return $p; }
  return null;
}
function prize_ref(): string {
  $a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; $s = '';
  for ($i = 0; $i < 6; $i++) $s .= $a[random_int(0, strlen($a) - 1)];
  return 'LRP27-' . $s;
}
// prize/papers.tsv: reference, when its paper arrived. Returns when one last arrived under this reference ('' when
// none has); with $record the new arrival is written down
function prize_paper(string $dir, string $ref, bool $record): string {
  if ($dir === '' || !ensure_dir($dir . '/prize')) return '';
  $f = $dir . '/prize/papers.tsv'; $last = '';
  foreach ((is_file($f) ? file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) : []) ?: [] as $l) { $p = explode("\t", $l); if (($p[0] ?? '') === $ref) $last = $p[1] ?? ''; }
  if ($record) @file_put_contents($f, $ref . "\t" . gmdate('j F Y, H:i') . " UTC\n", FILE_APPEND | LOCK_EX);
  return $last;
}
// the note to the entrant: fixed words, with nothing typed into the form but the address it goes to; at most two a day
// to one address, so the form cannot be used to pester anyone
function prize_confirm(string $dir, string $to, string $subject, string $text): bool {
  global $TEST;
  if ($dir !== '' && ensure_dir($dir . '/rate')) {
    $f = $dir . '/rate/pc-' . substr(hash('sha256', salt($dir) . strtolower($to)), 0, 24) . '-' . gmdate('Ymd') . '.txt';
    $n = (int) @file_get_contents($f);
    if ($n >= 2) return false;
    @file_put_contents($f, (string) ($n + 1), LOCK_EX);
  }
  $from = 'research@' . DOMAIN;
  $headers = ['From: "The Epoch Institute" <' . $from . '>', 'Reply-To: <' . $from . '>', 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64',
    'Auto-Submitted: auto-replied'];
  $body = chunk_split(base64_encode($text));
  if ($TEST !== '') {
    return ensure_dir($TEST) && file_put_contents($TEST . '/' . gmdate('Ymd-His') . '-prize-confirm-' . bin2hex(random_bytes(3)) . '.eml',
      'To: ' . $to . "\r\nSubject: " . $subject . "\r\n" . implode("\r\n", $headers) . "\r\n\r\n" . $body) !== false;
  }
  return function_exists('mail') && mail($to, $subject, $body, implode("\r\n", $headers), '-f' . $from);
}

// ── Reading the form ─────────────────────────────────────────────────────────────────────────────────────────────────
function field(string $k): string { $v = $_POST[$k] ?? ''; return is_string($v) ? $v : ''; }

// one line (nothing that could break a header) or several, without control characters
function clean(string $v, bool $lines): string {
  $v = str_replace(["\r\n", "\r"], "\n", $v);
  $v = (string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $v);
  if (!$lines) $v = (string) preg_replace('/\s+/u', ' ', $v);
  return trim($v);
}

function chars(string $s): int { return (int) preg_match_all('/./us', $s); }

// a form's file (the article's by default; a prize paper or a proof of age with their own types), checked by its
// extension, size and first bytes; null when none was sent
function upload(string $field = 'file', array $types = FILE_TYPES, int $max = MAX_FILE, string $kinds = 'a Word, OpenDocument, RTF, PDF or text file', string $fallback = 'article'): ?array {
  $f = $_FILES[$field] ?? null;
  if (!is_array($f) || ($f['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) return null;
  $tooBig = 'The file is too large (' . intdiv($max, 1048576) . ' MB at most). Please email it to research@' . DOMAIN . ' instead.';
  if (in_array($f['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) || $f['size'] > $max) done(413, $tooBig);
  if ($f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) done(400, 'The file did not arrive. Please try again.');
  $ext = strtolower(pathinfo((string) $f['name'], PATHINFO_EXTENSION));
  if (!isset($types[$ext])) done(415, 'Please send ' . $kinds . '.');
  $data = (string) file_get_contents($f['tmp_name']);
  [$type, $magic] = $types[$ext];
  if ($magic === '' ? !preg_match('//u', $data) : strncmp($data, $magic, strlen($magic)) !== 0) {
    done(415, 'That file is not what its name says. Please send ' . $kinds . '.');
  }
  // the name: letters, digits and plain punctuation (no path, quote or control characters), at most 80 characters, so
  // its encoded form keeps the mail's header lines under 998 characters
  $name = (string) preg_replace('/[^\p{L}\p{M}\p{N}\p{Pd} ._(),\'&+\[\]]+/u', '_', basename(str_replace('\\', '/', (string) $f['name'])));
  $name = trim(preg_replace('/\s+/u', ' ', $name) ?? '', ' .');
  if ($name === '' || strtolower(pathinfo($name, PATHINFO_EXTENSION)) !== $ext) $name = $fallback . '.' . $ext;
  if (chars($name) > 80) $name = preg_replace('/^(.{0,70}).*$/us', '$1', $name) . '.' . $ext;
  return ['name' => $name, 'type' => $type, 'data' => $data];
}

// ── Writing the mail ─────────────────────────────────────────────────────────────────────────────────────────────────
// a header's text: plain ASCII as it is, anything else as UTF-8 encoded-words (folded, none longer than the limit)
function header_text(string $s): string {
  if (!preg_match('/[^\x20-\x7E]/', $s)) return $s;
  $words = []; $cur = '';
  foreach (preg_split('//u', $s, -1, PREG_SPLIT_NO_EMPTY) ?: [] as $ch) {
    if (strlen($cur . $ch) > 45) { $words[] = $cur; $cur = ''; }
    $cur .= $ch;
  }
  if ($cur !== '') $words[] = $cur;
  return implode("\r\n ", array_map(function ($w) { return '=?UTF-8?B?' . base64_encode($w) . '?='; }, $words));
}

// a name and address for Reply-To: the name always quoted (or encoded), so a colon or @ in it ("Eve Bcc: x@y") stays
// part of the name and cannot read as an address list
function mailbox(string $name, string $email): string {
  if ($name === '') return '<' . $email . '>';
  $n = preg_match('/[^\x20-\x7E]/', $name) ? header_text($name) : '"' . str_replace(['\\', '"'], ['\\\\', '\\"'], $name) . '"';
  return $n . ' <' . $email . '>';
}

// ── The request ─────────────────────────────────────────────────────────────────────────────────────────────────────
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'GET' || $method === 'HEAD') {
  [$dir, $where] = private_dir();
  $JSON = true;
  header('Content-Type: application/json; charset=utf-8');
  $up = ini_bytes((string) ini_get('upload_max_filesize')); $post = ini_bytes((string) ini_get('post_max_size'));
  echo json_encode(['ok' => true, 'php' => PHP_MAJOR_VERSION . '.' . PHP_MINOR_VERSION, 'mail' => function_exists('mail'),
    'uploads' => (bool) ini_get('file_uploads'), 'maxUpload' => $post > 0 ? min($up, $post) : $up, 'private' => $where, 'writable' => $dir !== '']);
  exit;
}
if ($method !== 'POST') { header('Allow: GET, POST'); done(405, 'Not available.'); }
// a body larger than post_max_size arrives empty
if (!$_POST && !$_FILES && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) done(413, 'That was too large to send. Please email it to research@' . DOMAIN . ' instead.');

// only the Institute's own pages may post here
$origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
$referer = (string) ($_SERVER['HTTP_REFERER'] ?? '');
$from = $origin !== '' ? $origin : (string) preg_replace('#^(https?://[^/]+).*$#s', '$1', $referer);
if (!($from === SITE || ($TEST !== '' && preg_match('#^http://localhost(:\d+)?$#', $from)))) done(403, 'Please use the form on the-epoch-institute.org.');

$kind = clean(field('kind'), false);
// "Was this page useful?" (shared-nav.js): counted in the private folder (feedback/<year-month>.tsv: time, page, yes or
// no), never mailed and outside the mail limits; at most 30 a day from one sender. Nothing about the sender is kept.
if ($kind === 'feedback') {
  $page = clean(field('page'), false); $u = clean(field('useful'), false);
  if (trim(field('_gotcha')) !== '') done(200);
  if (!preg_match('#^/[A-Za-z0-9/_\-]{0,200}$#', $page) || ($u !== 'yes' && $u !== 'no')) done(400, 'This form is not known.');
  [$fdir] = private_dir();
  if ($fdir !== '' && ensure_dir($fdir . '/feedback') && ensure_dir($fdir . '/rate')) {
    $ff = $fdir . '/rate/fb-' . substr(hash('sha256', salt($fdir) . client_ip()), 0, 24) . '-' . gmdate('Ymd') . '.txt';
    $fn = (int) @file_get_contents($ff);
    if ($fn < 30) {
      @file_put_contents($ff, (string) ($fn + 1), LOCK_EX);
      @file_put_contents($fdir . '/feedback/' . gmdate('Y-m') . '.tsv', gmdate('c') . "\t$page\t$u\n", FILE_APPEND | LOCK_EX);
    }
  }
  done(200);
}
$key = $kind === 'contact' ? 'contact:' . (clean(field('topic'), false) ?: 'other') : $kind;
if (!isset(ROUTES[$key], FIELDS[$kind])) done(400, 'This form is not known.');
[$box, $label] = ROUTES[$key];
$to = $box . '@' . DOMAIN;

[$dir, $where] = private_dir();
$logLine = function (string $result, int $bytes = 0) use ($dir, $key, $to) {
  if ($dir !== '' && ensure_dir($dir . '/log')) @file_put_contents($dir . '/log/' . gmdate('Y-m') . '.log', gmdate('c') . "\t$key\t$to\t$bytes\t$result\n", FILE_APPEND | LOCK_EX);
};

// the field people do not see: filled in, it was a robot (thanked, and nothing is sent)
if (trim(field('_gotcha')) !== '') { $logLine('honeypot'); done(200); }
// a prize form outside its days: refused before anything is read
$isPrize = isset(PRIZE[$kind]);
if ($isPrize) {
  [$opens, $closes, $early, $late] = PRIZE[$kind]; $today = prize_day();
  if ($today < $opens) { $logLine('refused: not open'); done(403, $early); }
  if ($today > $closes) { $logLine('refused: closed'); done(403, $late . ' Questions: info@' . DOMAIN . '.'); }
}
$v = []; $missing = []; $errors = [];
foreach (FIELDS[$kind] as $f => [$name, $required, $max, $lines]) {
  $x = clean(field($f), $lines);
  if ($x !== '' && !preg_match('//u', $x)) { $errors[] = $name . ' could not be read.'; $x = ''; }
  if ($required && $x === '') $missing[] = $name;
  if (chars($x) > $max) $errors[] = $name . ' is too long (' . number_format($max) . ' characters at most).';
  $v[$f] = $x;
}
if (($v['email'] ?? '') !== '' && !filter_var($v['email'], FILTER_VALIDATE_EMAIL)) $errors[] = 'The email address does not look right.';
if ($kind === 'opinion' && preg_match_all('#https?://|www\.#i', $v['opinion']) > 5) $errors[] = 'Please keep links to a few.';
$file = null;
if ($kind === 'article') {
  $file = upload();
  $words = count(preg_split('/\s+/u', $v['article'], -1, PREG_SPLIT_NO_EMPTY) ?: []);
  if (!$file && $words < 100) $errors[] = 'Please attach your article, or paste the whole text (at least 100 words).';
}
// the prize forms: the choices, the declaration, and for a registration the abstract's length, the guardian of a Young
// Scholar and the proof of age; for a paper its file
if ($isPrize) {
  if ($v['category'] !== '' && !isset(PRIZE_CATS[$v['category']])) $errors[] = 'Please choose a category.';
  if ($v['track'] !== '' && !isset(PRIZE_TRACKS[$v['track']])) $errors[] = 'Please choose a track.';
  if ($v['declaration'] !== 'yes') $errors[] = 'Please tick the declaration that the work is your own.';
}
if ($kind === 'prize-register') {
  $words = count(preg_split('/\s+/u', $v['abstract'], -1, PREG_SPLIT_NO_EMPTY) ?: []);
  if ($words > 300) $errors[] = 'The abstract is ' . $words . ' words long; the limit is 300.';
  if ($v['category'] === 'young') {
    if ($v['guardian_name'] === '') $missing[] = 'Name of a parent or guardian';
    if ($v['guardian_email'] === '') $missing[] = 'Email of a parent or guardian';
    elseif (!filter_var($v['guardian_email'], FILTER_VALIDATE_EMAIL)) $errors[] = 'The email address of the parent or guardian does not look right.';
    elseif (strtolower($v['guardian_email']) === strtolower($v['email'])) $errors[] = 'The email address of the parent or guardian must be their own, not the entrant\'s.';
    if ($v['guardian_consent'] !== 'yes') $errors[] = 'A parent or guardian must agree: please tick their consent.';
  } else {
    $v['guardian_name'] = $v['guardian_email'] = $v['guardian_consent'] = '';   // not asked of the Open category: not kept
  }
  $file = upload('id', ID_TYPES, MAX_ID, 'a JPG or PNG picture or a PDF', 'proof-of-age');
  if (!$file) $errors[] = 'Please attach your proof of age: a student ID or another document that shows your date of birth.';
}
if ($kind === 'prize-paper') {
  $file = upload('file', PAPER_TYPES, MAX_FILE, 'a Word (.docx) or PDF file', 'paper');
  if (!$file) $errors[] = 'Please attach your paper as a Word (.docx) or PDF file.';
}
if ($missing) array_unshift($errors, 'Please fill in: ' . implode(', ', $missing) . '.');
if ($errors) { $logLine('refused'); done(400, implode(' ', $errors)); }
// one entry per person, and a paper only from an address that registered
$reg = null; $ref = '';
if ($isPrize) {
  $reg = prize_find($dir, $v['email']);
  if ($kind === 'prize-register' && $reg) {
    $logLine('refused: registered');
    done(409, 'This email address is already registered, and each person may enter once. To change your entry, write to research@' . DOMAIN . '.');
  }
  if ($kind === 'prize-paper' && !$reg) {
    $logLine('refused: not registered');
    done(404, 'We found no registration under this email address. Please use the address you registered with, or write to research@' . DOMAIN . '.');
  }
  $ref = $reg ? $reg[0] : prize_ref();
}
// the limits count messages that would be sent: a form sent back for a missing field uses none up
if ($dir !== '' && !($isPrize ? rate_ok($dir, PRIZE_LIMITS, PRIZE_DAY_TOTAL, 'prize-') : rate_ok($dir))) {
  $logLine('rate limit');
  done(429, 'Too many messages have come from here today. Please try again later, or write to ' . $to . '.');
}

// the subject: what it is, and the page, title or name (a prize entry: its reference and category, never the name)
$detail = $kind === 'article' ? $v['title'] : ($key === 'contact:correction' && $v['page'] !== '' ? $v['page'] : ($v['name'] ?? $v['email']));
if ($isPrize) $detail = $ref . ' (' . PRIZE_CATS[$v['category']] . ')';
$subject = $label . ($detail !== '' ? ': ' . $detail : '');
if (chars($subject) > 150) $subject = preg_replace('/^(.{0,147}).*$/us', '$1', $subject) . '...';

// what the mail shows of each field: a prize form's choices by their names, its ticks as words
$show = $v; $notes = [];
if ($isPrize) {
  $show['category'] = PRIZE_CATS[$v['category']]; $show['track'] = PRIZE_TRACKS[$v['track']]; $show['declaration'] = 'ticked';
  if (($v['guardian_consent'] ?? '') === 'yes') $show['guardian_consent'] = 'ticked';
  $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
  if ($kind === 'prize-register') {
    $file['name'] = $ref . '-proof-of-age.' . $ext;
    $notes[] = 'The proof of age is attached to this mail only: the website keeps no copy of it. Delete it by 28 February 2027 (docs/MAIL.md).';
  } else {
    $file['name'] = $ref . '.' . $ext;   // the entrant's own file name could carry their name: judging is blind
    $before = prize_paper($dir, $ref, false);
    if ($before !== '') $notes[] = 'This replaces the paper sent under the same reference on ' . $before . '.';
    if ($reg[2] !== $v['category']) $notes[] = 'Note: registered in the category ' . (PRIZE_CATS[$reg[2]] ?? $reg[2]) . '; this form says ' . PRIZE_CATS[$v['category']] . '.';
    if ($reg[3] !== $v['track']) $notes[] = 'Note: registered in the track "' . (PRIZE_TRACKS[$reg[3]] ?? $reg[3]) . '"; this form says "' . PRIZE_TRACKS[$v['track']] . '".';
    $notes[] = 'Judging is blind: check that the file holds no name before it goes to the judges (docs/MAIL.md).';
  }
}

// the text: every field, the long ones last, then where and when it was sent
$when = gmdate('j F Y, H:i') . ' UTC';
$text = $label . ', sent from the website on ' . $when . "\n\n";
if ($isPrize) $text .= 'Reference: ' . $ref . "\n";
foreach (FIELDS[$kind] as $f => [$name, , , $lines]) {
  if (!$lines && $show[$f] !== '') $text .= $name . ': ' . $show[$f] . "\n";
}
if (($v['email'] ?? '') !== '' && $kind !== 'newsletter') $text .= "(Reply to this email to answer them.)\n";
foreach (FIELDS[$kind] as $f => [$name, , , $lines]) {
  if ($lines && $show[$f] !== '') $text .= "\n" . $name . ":\n" . $show[$f] . "\n";
}
if ($file) $text .= "\nAttached: " . $file['name'] . ' (' . max(1, (int) round(strlen($file['data']) / 1024)) . " KB)\n";
foreach ($notes as $n) $text .= "\n" . $n . "\n";
$hints = [
  'article' => 'To publish it on the site, see docs/MAIL.md (data/community/articles.json).',
  'opinion' => 'To show it on the Community page, add it to the OPINIONS list in the community page (docs/MAIL.md).',
  'newsletter' => 'Every sign-up is also listed in subscribers.csv in the private folder epoch-mail (docs/MAIL.md).',
];
if (isset($hints[$kind])) $text .= "\n" . $hints[$kind] . "\n";
$text .= "\n-- \nSent from " . (strpos($referer, SITE . '/') === 0 ? clean($referer, false) : SITE) . "\n";

// the mail itself: plain text (base64, so long pasted paragraphs are safe), the file attached when there is one
$headers = ['From: "Epoch Institute website" <' . $to . '>', 'MIME-Version: 1.0'];
if (($v['email'] ?? '') !== '' && $kind !== 'newsletter') $headers[] = 'Reply-To: ' . mailbox($v['name'] ?? '', $v['email']);
if ($file) {
  $b = 'epoch-' . bin2hex(random_bytes(12));
  $ascii = (string) preg_replace('/[^A-Za-z0-9 ._()-]/', '_', $file['name']);
  $headers[] = 'Content-Type: multipart/mixed; boundary="' . $b . '"';
  $body = "This is a message in MIME format.\r\n\r\n--$b\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" .
    chunk_split(base64_encode($text)) . "--$b\r\nContent-Type: " . $file['type'] . ";\r\n name=\"" . $ascii . "\"\r\nContent-Transfer-Encoding: base64\r\n" .
    "Content-Disposition: attachment;\r\n filename=\"" . $ascii . "\";\r\n filename*=UTF-8''" . rawurlencode($file['name']) . "\r\n\r\n" .
    chunk_split(base64_encode($file['data'])) . "--$b--\r\n";
} else {
  $headers[] = 'Content-Type: text/plain; charset=UTF-8';
  $headers[] = 'Content-Transfer-Encoding: base64';
  $body = chunk_split(base64_encode($text));
}
$subjectHeader = header_text($subject);
if ($TEST !== '') {
  $sent = ensure_dir($TEST) && file_put_contents($TEST . '/' . gmdate('Ymd-His') . '-' . str_replace(':', '-', $key) . '-' . bin2hex(random_bytes(3)) . '.eml',
    'To: ' . $to . "\r\nSubject: " . $subjectHeader . "\r\n" . implode("\r\n", $headers) . "\r\n\r\n" . $body) !== false;
} else {
  $sent = function_exists('mail') && mail($to, $subjectHeader, $body, implode("\r\n", $headers), '-f' . $to);
}

// the private copy (and the newsletter list), then old copies go
$kept = false;
if ($dir !== '') {
  $stem = gmdate('Ymd-His') . '-' . str_replace(':', '-', $key) . '-' . bin2hex(random_bytes(3));
  $month = $dir . '/inbox/' . gmdate('Y-m');
  if (ensure_dir($month)) {
    $kept = @file_put_contents($month . '/' . $stem . '.txt', "To: $to\nSubject: $subject\n" . (($v['email'] ?? '') !== '' ? 'From: ' . ($v['name'] ?? '') . ' <' . $v['email'] . ">\n" : '') . "\n" . $text) !== false;
    // a proof of age is never written here: it exists only in the mail
    if ($file && $kind !== 'prize-register') @file_put_contents($month . '/' . $stem . '-' . $file['name'], $file['data']);
  }
  if ($kind === 'newsletter') {
    $h = @fopen($dir . '/subscribers.csv', 'c+');
    if ($h) {
      flock($h, LOCK_EX);
      $known = false; $email = strtolower($v['email']);
      while (($row = fgetcsv($h, 0, ',', '"', '')) !== false) { if (isset($row[1]) && ltrim(strtolower((string) $row[1]), "'") === ltrim($email, "'")) { $known = true; break; } }
      if (!$known) {
        fseek($h, 0, SEEK_END);
        if (ftell($h) === 0) fputcsv($h, ['date', 'email', 'source'], ',', '"', '');
        fputcsv($h, [gmdate('Y-m-d H:i'), csv_cell($v['email']), csv_cell($v['source'])], ',', '"', '');
      }
      fflush($h); flock($h, LOCK_UN); fclose($h);
    }
  }
  prune($dir);
}
$logLine($sent ? 'sent' : ($kept ? 'NOT SENT, kept' : 'NOT SENT'), strlen($body));
// a registration that was not mailed is no registration: its proof of age is nowhere, and the entrant must be free to
// send the form again
if (!$sent && ($kind === 'prize-register' || !$kept)) done(500, ($isPrize ? 'Your entry' : 'Your message') . ' could not be sent. Please write to ' . $to . '.');
if ($isPrize) {
  $EXTRA = ['ref' => $ref];
  $dates = "- Full paper due: 10 February 2027\n- Finalist interviews, held online: 16 to 17 February 2027\n- Finalists announced: 18 February 2027\n- Results: 21 February 2027\n";
  $close = "\nIf this was not you, or you wish to withdraw, write to research@" . DOMAIN . ".\n\nThe Epoch Institute\n" . PRIZE_PAGE . "\n";
  if ($kind === 'prize-register') {
    if ($dir !== '' && ensure_dir($dir . '/prize')) {
      @file_put_contents($dir . '/prize/registrations.tsv', implode("\t", [$ref, strtolower($v['email']), $v['category'], $v['track'], gmdate('c')]) . "\n", FILE_APPEND | LOCK_EX);
    }
    $THANKS = 'You are registered for the Language Research Prize 2027. Your reference is ' . $ref . '. The paper form opens on 21 January 2027, and the full paper is due on 10 February 2027.';
    prize_confirm($dir, $v['email'], 'Language Research Prize 2027: you are registered (' . $ref . ')',
      "Your registration for the Language Research Prize 2027 has reached The Epoch Institute.\n\nReference: " . $ref . "\nCategory: " . PRIZE_CATS[$v['category']] .
      "\nTrack: " . PRIZE_TRACKS[$v['track']] . "\n\nWhat happens next\n- From 21 January 2027 the paper form is open at " . PRIZE_PAGE . "#paper. Send your paper there, with this email address.\n" . $dates .
      "\nJudging is blind: the file you send must not contain your name.\n" . $close);
  } else {
    prize_paper($dir, $ref, true);
    $THANKS = 'Your paper for the Language Research Prize 2027 has arrived, under the reference ' . $ref . '. Finalists are announced on 18 February 2027.';
    prize_confirm($dir, $v['email'], 'Language Research Prize 2027: your paper has arrived (' . $ref . ')',
      "Your paper for the Language Research Prize 2027 has reached The Epoch Institute.\n\nReference: " . $ref . "\nCategory: " . PRIZE_CATS[$v['category']] .
      "\nTrack: " . PRIZE_TRACKS[$v['track']] . "\n\nSending another file while the form is open, until the end of 10 February 2027 (UTC), replaces this one.\n\nWhat happens next\n" .
      substr($dates, strpos($dates, '- Finalist')) . $close);
  }
}
done(200);

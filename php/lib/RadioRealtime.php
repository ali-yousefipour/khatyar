<?php
/** Small, bounded RESP client for the local Redis radio notification bus. */
function kh_radio_redis_command(array $parts, float $timeout = 0.08) {
  $host = getenv('KHATYAR_RADIO_REDIS_HOST') ?: '127.0.0.1';
  $port = (int)(getenv('KHATYAR_RADIO_REDIS_PORT') ?: 6379);
  if ($port < 1 || $port > 65535) return false;
  $errno = 0; $error = '';
  $socket = @stream_socket_client("tcp://{$host}:{$port}", $errno, $error, $timeout, STREAM_CLIENT_CONNECT);
  if (!$socket) return false;
  stream_set_timeout($socket, 0, (int)($timeout * 1000000));
  $request = '*' . count($parts) . "\r\n";
  foreach ($parts as $part) { $part = (string)$part; $request .= '$' . strlen($part) . "\r\n" . $part . "\r\n"; }
  $offset = 0; $length = strlen($request);
  while ($offset < $length) {
    $written = @fwrite($socket, substr($request, $offset));
    if (!is_int($written) || $written < 1) { fclose($socket); return false; }
    $offset += $written;
  }
  $line = @fgets($socket, 4096);
  fclose($socket);
  if (!is_string($line) || $line === '' || $line[0] === '-') return false;
  if ($line[0] === '+') return rtrim(substr($line, 1));
  if ($line[0] === ':') return (int)substr($line, 1);
  return false;
}

function kh_radio_realtime_ticket(array $grant): ?string {
  $ticket = bin2hex(random_bytes(24));
  $value = json_encode($grant, JSON_UNESCAPED_SLASHES);
  if (!is_string($value) || strlen($value) > 4096) return null;
  return kh_radio_redis_command(['SET', 'khatyar:radio:ticket:' . $ticket, $value, 'EX', '45', 'NX']) === 'OK' ? $ticket : null;
}

/** Publish only after the MySQL message transaction commits. Failure is safe:
 * foreground polling and cursor recovery remain the authoritative fallback. */
function kh_radio_realtime_publish(int $channelId, int $messageId): bool {
  if ($channelId < 1 || $messageId < 1) return false;
  $payload = json_encode(['channel_id'=>$channelId, 'message_id'=>$messageId], JSON_UNESCAPED_SLASHES);
  if (!is_string($payload)) return false;
  return kh_radio_redis_command(['PUBLISH', 'khatyar:radio:events', $payload]) !== false;
}

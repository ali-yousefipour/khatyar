#!/usr/bin/env python3
"""Read-only load probe for an isolated staging instance.

Example:
  python3 tools/attendance_load_probe.py --url https://staging.example.com --users 50
  python3 tools/attendance_load_probe.py --url https://staging.example.com --users 100

Does not generate real attendance, traffic writes, or login requests.
Requires explicit --allow-host for a non-local staging host. Production domains and redirects are forbidden.
"""
import argparse
import concurrent.futures
import json
import os
import statistics
import time
import urllib.error
import urllib.parse
import urllib.request

PRODUCTION_DOMAINS = ('khat-yar.ir', 'khatyar.ir', 'yousefipour.ir')
LOCAL_HOSTS = ('localhost', '127.0.0.1', '::1')

def validate_staging_url(url, allowed_host=''):
    parsed = urllib.parse.urlsplit(url)
    host = (parsed.hostname or '').lower().rstrip('.')
    if any(host == domain or host.endswith('.' + domain) for domain in PRODUCTION_DOMAINS):
        raise ValueError('Load testing production is prohibited')
    if parsed.scheme not in ('http', 'https') or not host or parsed.username or parsed.password or parsed.query or parsed.fragment or parsed.path not in ('', '/'):
        raise ValueError('Specify a staging origin without credentials, path, query or fragment')
    if host not in LOCAL_HOSTS and (host != allowed_host.lower().rstrip('.') or parsed.scheme != 'https'):
        raise ValueError('Specify --allow-host with an isolated HTTPS staging hostname')
    return url.rstrip('/')

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        # Never send load or bearer credentials to a redirected destination.
        return None

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', required=True)
    parser.add_argument('--users', type=int, choices=(5,10,25,50,100), default=5)
    parser.add_argument('--allow-host', default='', help='Explicit staging hostname')
    parser.add_argument('--path', choices=('/api/health','/api/my/checkin-config','/api/my/work-timer'), default='/api/health')
    parser.add_argument('--token-env', default='KHATYAR_STAGING_TOKEN')
    parser.add_argument('--timeout', type=float, default=12.0)
    parser.add_argument('--max-p95-ms', type=float, default=2000.0, help='Acceptance threshold for staging p95 latency')
    args = parser.parse_args()
    if not 0 < args.timeout <= 60 or not 0 < args.max_p95_ms <= 60000:
        parser.error('Timeout and p95 threshold must be positive and bounded')
    try:
        url = validate_staging_url(args.url, args.allow_host)
    except ValueError as exc:
        parser.error(str(exc))
    probe = url + args.path
    token = os.environ.get(args.token_env, '')
    if args.path != '/api/health' and not token:
        parser.error('Authenticated staging route requires an access token supplied through the environment')
    def single(_):
        begin = time.monotonic()
        try:
            headers={'Cache-Control':'no-store'}
            if token: headers['Authorization']='Bearer '+token
            request = urllib.request.Request(probe, headers=headers)
            with urllib.request.build_opener(NoRedirect()).open(request, timeout=args.timeout) as response:
                status = response.status
                # Read response to measure full service time.
                response.read()
        except urllib.error.HTTPError as error: status = error.code
        except Exception: status = 0
        return status, round((time.monotonic()-begin)*1000,1)
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.users) as pool:
        results = list(pool.map(single, range(args.users)))
    durations = sorted(ms for _, ms in results)
    successful = sum(status==200 for status,_ in results)
    # Nearest-rank percentile; a nonzero error count is a failed acceptance gate.
    p95 = durations[max(0, (95 * len(durations) + 99) // 100 - 1)]
    codes = {}
    for status, _ in results:
        codes[str(status)] = codes.get(str(status), 0) + 1
    passed = successful == len(results) and p95 <= args.max_p95_ms
    print(json.dumps({'path':args.path,'users':args.users,'requests':len(results),'successful':successful,
        'error_count':len(results)-successful,'status_counts':codes,'median_ms':statistics.median(durations),
        'p95_ms':p95,'max_ms':max(durations),'max_p95_ms':args.max_p95_ms,'passed':passed}, ensure_ascii=False))
    return 0 if passed else 1
if __name__ == '__main__': raise SystemExit(main())

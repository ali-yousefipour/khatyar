const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const deploy = fs.readFileSync(path.join(root, '.github/workflows/deploy-php.yml'), 'utf8');
const index = fs.readFileSync(path.join(root, 'php/app/index.php'), 'utf8');

assert.ok(fs.existsSync(path.join(root, 'php/lib/RoleAccess.php')), 'role access library exists');
assert.ok(index.indexOf('require_once "$ROOT/lib/RoleAccess.php"') < index.indexOf('function kh_route_params'), 'role policy loads outside router extraction fixture');
assert.ok(deploy.includes('lib/RoleAccess.php lib/Db.php'), 'payload builder includes the policy library');
assert.ok(deploy.includes('[ -f deploy-payload/lib/RoleAccess.php ]'), 'policy library triggers protected deployment');
assert.ok(deploy.includes("'RoleAccess.php' => 'RoleAccess.php',"), 'host installer allowlists the policy library');
assert.ok(deploy.split('\n').some(line => line.includes('for name in Media.php') && line.includes('RoleAccess.php')), 'policy library is staged before route activation');
assert.ok(deploy.split('\n').some(line => line.includes('for name in Db.php Jwt.php Http.php') && line.includes('RoleAccess.php')), 'installer verifies the installed checksum');
assert.ok(deploy.split('\n').some(line => line.includes('for name in FormAnswerMedia.php') && line.includes('RoleAccess.php')), 'policy library is required for complete attendance deployment');
assert.ok(deploy.split('\n').filter(line => line.includes('lib/RoleAccess.php')).length >= 3, 'protected policy file is excluded from direct FTP and handled by the host installer');
assert.ok(deploy.includes('node tests/role_access_deployment_test.cjs'), 'deployment workflow runs this contract');
console.log('PASS role access deployment: payload, protected staging, installer allowlist and checksum contract');

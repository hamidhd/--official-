import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const rootDir = process.cwd();
const pkgPath = path.join(rootDir, 'package.json');
const tauriConfPath = path.join(rootDir, 'src-tauri', 'tauri.conf.json');
const cargoPath = path.join(rootDir, 'src-tauri', 'Cargo.toml');

// 1. Read current version from package.json
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const currentVersion = pkg.version || '0.1.0';
const [major, minor, patch] = currentVersion.split('.').map(Number);

// 2. Determine bump type from git commits
let bumpType = 'patch'; // default
try {
  // Get commit messages since last tag, or last commit if no tags
  let commitLogs = '';
  try {
    const latestTag = execSync('git describe --tags --abbrev=0 2>/dev/null', { encoding: 'utf8' }).trim();
    if (latestTag) {
      commitLogs = execSync(`git log ${latestTag}..HEAD --pretty=format:"%B"`, { encoding: 'utf8' });
    }
  } catch {
    // No tags found; use last 5 commits
    commitLogs = execSync('git log -n 5 --pretty=format:"%B"', { encoding: 'utf8' });
  }

  const lines = commitLogs.toLowerCase();

  if (lines.includes('breaking change') || lines.includes('feat!:') || lines.includes('fix!:')) {
    bumpType = 'major';
  } else if (lines.includes('feat:') || lines.includes('feat(') || lines.includes('feature:')) {
    bumpType = 'minor';
  } else {
    bumpType = 'patch';
  }
} catch (e) {
  console.log('Git history check fallback to patch bump:', e.message);
  bumpType = 'patch';
}

// 3. Calculate new version
let newVersion = '';
if (bumpType === 'major') {
  newVersion = `${major + 1}.0.0`;
} else if (bumpType === 'minor') {
  newVersion = `${major}.${minor + 1}.0`;
} else {
  newVersion = `${major}.${minor}.${patch + 1}`;
}

console.log(`Bumping version from ${currentVersion} -> ${newVersion} (${bumpType} bump)`);

// 4. Update package.json & package-lock.json
pkg.version = newVersion;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');

const lockPath = path.join(rootDir, 'package-lock.json');
if (fs.existsSync(lockPath)) {
  try {
    const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
    lock.version = newVersion;
    if (lock.packages && lock.packages['']) {
      lock.packages[''].version = newVersion;
    }
    fs.writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n', 'utf8');
  } catch (e) {
    console.log('Could not update package-lock.json:', e.message);
  }
}

// 5. Update src-tauri/tauri.conf.json
if (fs.existsSync(tauriConfPath)) {
  const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, 'utf8'));
  tauriConf.version = newVersion;
  fs.writeFileSync(tauriConfPath, JSON.stringify(tauriConf, null, 2) + '\n', 'utf8');
}

// 6. Update src-tauri/Cargo.toml
if (fs.existsSync(cargoPath)) {
  let cargoContent = fs.readFileSync(cargoPath, 'utf8');
  cargoContent = cargoContent.replace(/^version\s*=\s*"[^"]+"/m, `version = "${newVersion}"`);
  fs.writeFileSync(cargoPath, cargoContent, 'utf8');
}

// 7. Write to GitHub Output if available in CI
if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `new_version=${newVersion}\n`);
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `bump_type=${bumpType}\n`);
}

console.log(`Successfully updated version to ${newVersion}`);

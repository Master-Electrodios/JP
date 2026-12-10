#!/usr/bin/env python3
"""Export only release sources. Never recurse over the working tree or volumes."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import os

root = Path(__file__).resolve().parent.parent
files = [root / s for s in (
    'README.md', 'DEPLOYMENT.md', 'Dockerfile', 'docker-compose.yml', '.dockerignore',
    '.gitignore', '.gitattributes', '.env.example', '.github/workflows/publish.yml',
    'package.json', 'package-lock.json', 'next.config.ts', 'tsconfig.json',
    'postcss.config.mjs', 'eslint.config.mjs', 'drizzle.config.ts', 'next-env.d.ts',
    'deploy/start.sh', 'deploy/healthcheck.mjs', 'deploy/bootstrap.ts',
    'deploy/build-bootstrap.mjs', 'deploy/create-database.psql',
    'deploy/smoke-image.sh', 'deploy/smoke-requests.mjs', 'deploy/package-source.py',
)]
for directory, patterns in [('src', ['*.ts', '*.tsx', '*.css']), ('public/images', ['*.jpg']), ('drizzle', ['*.sql', '*.json'])]:
    for pattern in patterns:
        files.extend((root / directory).rglob(pattern))
out = root / 'artifacts/juegospirata-coolify.zip'
out.parent.mkdir(exist_ok=True)
tmp = out.with_suffix('.tmp')
with ZipFile(tmp, 'w', compression=ZIP_DEFLATED, compresslevel=6) as archive:
    for file in sorted(set(files)):
        if file.is_symlink() or not file.is_file() or not file.resolve().is_relative_to(root):
            raise ValueError(f'Ruta no válida: {file.name}')
        archive.write(file, file.relative_to(root))
os.replace(tmp, out)
print(f'{out.name}: {out.stat().st_size} bytes · SHA256 {hashlib.sha256(out.read_bytes()).hexdigest()}')

#!/usr/bin/env python3
"""Fresh host installation or an isolated, disposable rehearsal."""
import argparse
import base64
import getpass
import os
from pathlib import Path
import re
import secrets
import subprocess as sp
import tempfile
import time

OPS = Path(__file__).resolve().parent
os.umask(0o077)
docker = ["docker"] if os.geteuid() == 0 else ["sudo", "docker"]


def run(cmd, data=None, capture=False, check=True):
    return sp.run(cmd, check=check, input=data, text=True,
                  stdout=sp.PIPE if capture else None)


def env(path, **values):
    with path.open("x") as f:
        for key, value in values.items():
            print(f"{key}={value}", file=f)


def install(args, dest, project, password):
    tag, domain = args.tag, args.domain
    for name in ("NL_PRIVATE", "NL_TAG", "COMPOSE_FILE", "COMPOSE_PROJECT_NAME", "COMPOSE_PROFILES"):
        os.environ.pop(name, None)
    origin = "https://" + domain
    # Rehearsals use a unique project, no host ports, no gateway and no external network.
    for kind in ["api", "web"]:
        run(docker + ["image", "inspect", "-f", "{{.Id}}", f"nextlearn-{kind}:{tag}"])
    origin_check = run(docker + ["run", "--rm", "--network", "none", "--entrypoint", "sh",
                  f"nextlearn-web:{tag}", "-ec",
                  'grep -Fq "\\"$1\\"" /usr/share/nginx/html/assets/api-client-*.js', "sh", origin],check=False)
    if origin_check.returncode:
        raise SystemExit("Web origin check failed. Verify Docker and rebuild for the selected HTTPS origin.")
    for kind in ["container", "network", "volume"]:
        if run(docker + [kind, "ls"] + (["-a"] if kind == "container" else []) +
               ["-q", "--filter", "label=com.docker.compose.project=" + project], capture=True).stdout.strip():
            raise SystemExit("Existing project detected. Use the update procedure.")
    for name in ("pg", "cache", "objects"):
        if run(docker + ["volume", "ls", "-q", "--filter",
                         f"name=^{project}_{name}$"], capture=True).stdout.strip():
            raise SystemExit("Existing volume detected. Refusing installation.")
    dest.mkdir(mode=0o700, parents=True, exist_ok=False)
    compose = (OPS / "compose.yml").read_text()
    if args.rehearse:
        compose = re.sub(r'^    ports:.*\n', '', compose, flags=re.M)
        compose = compose.split("  gateway:\n")[0] + "volumes:\n" + compose.rsplit("\nvolumes:\n", 1)[1]
        compose += "\nnetworks:\n  default:\n    internal: true\n"
        if "ports:" in compose or "gateway:" in compose:
            raise SystemExit("Unsafe rehearsal configuration")
    (dest / "compose.yml").write_text(compose.replace("name: nextlearn\n", f"name: {project}\n", 1))
    (dest / "Caddyfile").write_text(domain + " {\n" + (OPS / "Caddyfile").read_text().split("\n", 1)[1])
    key = secrets.token_hex
    owner, app, access, secret = key(32), key(32), key(10), key(20)
    env(dest / "compose.env", NL_TAG=tag, NL_PRIVATE=str(dest))
    env(dest / "db.env", POSTGRES_PASSWORD=key(32), POSTGRES_DB="nextlearn")
    env(dest / "rustfs.env", RUSTFS_ACCESS_KEY=access, RUSTFS_SECRET_KEY=secret,
        RUSTFS_CONSOLE_ENABLE="false")
    env(dest / "api.env", NODE_ENV="production", PORT=3120, LISTEN_HOST="0.0.0.0",
        DATABASE_URL=f"postgres://nl_owner:{owner}@db:5432/nextlearn",
        LMS_DATABASE_URL=f"postgres://nl_app:{app}@db:5432/nextlearn",
        JWT_SECRET=key(48), JWT_REFRESH_SECRET=key(48), JWT_EXPIRATION_TIME="15m",
        MASTER_KEY=base64.b64encode(secrets.token_bytes(32)).decode(), ANALYTICS_SECRET=key(48),
        REDIS_URL="redis://cache:6379", CORS_ORIGIN=origin, EMAIL_ADAPTER="disabled",
        SMTP_HOST="localhost", SMTP_USER="", SMTP_PASSWORD="", SMTP_PORT=465,
        SMTP_EMAIL_FROM="noreply@" + domain, S3_ENDPOINT=origin, S3_REGION="us-east-1",
        S3_ACCESS_KEY_ID=access, S3_SECRET_ACCESS_KEY=secret, S3_BUCKET_NAME="nextlearn-media",
        WORKER_CONCURRENCY=2, HELPDESK_ENABLED="false", SEMANTIC_SEARCH_BACKGROUND_INDEXING_ENABLED="false")
    base = docker + ["compose", "--env-file", str(dest / "compose.env"), "-p", project,
                     "-f", str(dest / "compose.yml")]

    def dc(*parts, **kw):
        return run(base + list(parts), **kw)

    def start(*services):
        dc("up", "-d", "--wait", "--wait-timeout", "240", "--pull",
           "never" if args.rehearse else "missing", *services)

    def job(code, **kw):
        return dc("run", "--rm", "--no-deps", "-T", "--entrypoint", "node",
                  "api", "-e", code, **kw)

    try:
        dc("config", "--quiet")
        start("db", "cache", "storage")
        # The temporary initdb server accepts Unix sockets before the real TCP listener starts.
        for _ in range(60):
            if dc("exec", "-T", "db", "pg_isready", "-q", "-h", "127.0.0.1",
                  "-U", "postgres", "-d", "nextlearn", check=False).returncode == 0:
                break
            time.sleep(2)
        else:
            raise RuntimeError("PostgreSQL TCP readiness timed out")
        dc("exec", "-T", "db", "psql", "-q", "-v", "ON_ERROR_STOP=1",
           "-U", "postgres", "-d", "nextlearn", data=f"""
BEGIN;
CREATE ROLE nl_owner LOGIN PASSWORD '{owner}';
CREATE ROLE nl_app LOGIN PASSWORD '{app}';
GRANT nl_app TO nl_owner;
ALTER DATABASE nextlearn OWNER TO nl_owner;
REVOKE ALL ON DATABASE nextlearn FROM PUBLIC;
GRANT CONNECT, CREATE ON DATABASE nextlearn TO nl_app;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT ALL ON SCHEMA public TO nl_owner;
ALTER DEFAULT PRIVILEGES FOR ROLE nl_owner IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO nl_app;
ALTER DEFAULT PRIVILEGES FOR ROLE nl_owner IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO nl_app;
CREATE EXTENSION IF NOT EXISTS vector;
COMMIT;
""")
        job("""
const {S3Client, CreateBucketCommand, PutObjectCommand, GetObjectCommand, DeleteObjectCommand}=require('@aws-sdk/client-s3');
const e=process.env, Bucket=e.S3_BUCKET_NAME, Key='installation-check';
const s=new S3Client({endpoint:'http://storage:9000',forcePathStyle:true,region:e.S3_REGION,
credentials:{accessKeyId:e.S3_ACCESS_KEY_ID,secretAccessKey:e.S3_SECRET_ACCESS_KEY}});
(async()=>{
await s.send(new CreateBucketCommand({Bucket}));
await s.send(new PutObjectCommand({Bucket,Key,Body:'ready'}));
if(await (await s.send(new GetObjectCommand({Bucket,Key}))).Body.transformToString()!=='ready')throw Error('Storage check failed');
await s.send(new DeleteObjectCommand({Bucket,Key}));
await require('./dist/src/storage/db/database-migration.service').runDatabaseMigrations();
})().then(()=>process.exit(0)).catch(e=>{console.error(e.name,e.code);process.exit(1)});
""")
        bootstrap = """const [email,pass]=require('fs').readFileSync(0,'utf8').split('\\n');
process.env.NL_ADMIN_EMAIL=email;process.env.NL_ADMIN_PASSWORD=pass;
require('./dist/scripts/bootstrap-nextlearn.js');"""
        credentials = args.email + "\n" + password
        job(bootstrap, data=credentials)
        if args.rehearse and job(bootstrap, data=credentials, check=False).returncode == 0:
            raise RuntimeError("Duplicate bootstrap accepted")
        start("api", "web")
        dc("exec", "-T", "api", "node", "-e", """
const [email,password]=require('fs').readFileSync(0,'utf8').split('\\n');
const origin=process.env.CORS_ORIGIN;
(async()=>{
const r=await fetch('http://127.0.0.1:3120/api/auth/login',{method:'POST',
headers:{origin,'Content-Type':'application/json','X-Forwarded-Host':new URL(origin).host,'X-Forwarded-Proto':'https'},
body:JSON.stringify({email,password})});
if(!r.ok||!(await r.json()).data.requiresPasswordChange)throw Error('Admin login verification: '+r.status);
console.log('First login and required password change verified');
})();""", data=credentials)
        if not args.rehearse:
            start("gateway")
            for _ in range(24):
                if run(["bash", str(OPS / "check-preview.sh"), origin], check=False).returncode == 0:
                    break
                time.sleep(5)
            else:
                raise RuntimeError("HTTPS verification failed. Check DNS and gateway logs.")
        print("Installation checks passed", flush=True)
    finally:
        if args.rehearse:
            dc("down", "-v", "--timeout", "15")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--rehearse", action="store_true")
    parser.add_argument("--domain")
    parser.add_argument("--tag")
    parser.add_argument("--dest", default="/opt/nextlearn/private")
    args = parser.parse_args()
    if not args.rehearse and not os.isatty(0):
        parser.error("Use an interactive terminal for a new production installation")
    args.tag = args.tag or input("Local release tag: ").strip()
    args.domain = (args.domain or input("DNS hostname matching the web build: ")).strip().lower()
    if len(args.domain)>253 or not re.fullmatch(r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}", args.domain):
        parser.error("Expected a DNS hostname")
    if not re.fullmatch(r"[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}", args.tag):
        parser.error("Invalid image tag")
    if args.rehearse:
        args.email = "admin@example.org"
        with tempfile.TemporaryDirectory() as root:
            install(args, Path(root) / "private", "nlcheck" + secrets.token_hex(6), secrets.token_hex(20))
    else:
        dest = Path(args.dest).absolute()
        if not re.fullmatch(r"[/A-Za-z0-9._-]+", str(dest)) or dest.exists():
            parser.error("Choose a new private directory with a simple path")
        args.email = input("First super administrator email: ").strip().lower()
        if not re.fullmatch(r"[\w.+-]+@[\w.-]+\.[a-z]{2,63}", args.email):
            parser.error("Invalid email")
        password = getpass.getpass("Initial password (20-64 characters): ")
        if not 20 <= len(password) <= 64 or len(password.encode()) > 72 or password != getpass.getpass("Repeat: "):
            parser.error("Invalid password or mismatch")
        if input(f"Type {args.domain} to deploy a fresh HTTPS site: ") != args.domain:
            parser.error("Cancelled")
        install(args, dest, "nextlearn", password)


if __name__ == "__main__":
    try:
        main()
    except sp.CalledProcessError as error:
        raise SystemExit(f"Installation command failed (exit {error.returncode}). Check service logs and preserve any existing private directory.") from None

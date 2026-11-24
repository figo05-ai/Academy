#!/usr/bin/env bash
# ==============================================================================
# Landscape Technical Office Academy — One-Command Development Startup
# Runs: Laravel 13 (port 8000) & Next.js 16 (port 3000)
# ==============================================================================

set -eo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TEMPLET_DIR="$ROOT_DIR/templet"

LARAVEL_PORT=8000
NEXT_PORT=3000

# Color definitions
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}==============================================================================${NC}"
echo -e "${CYAN}     Landscape Technical Office Academy — Development Environment            ${NC}"
echo -e "${CYAN}==============================================================================${NC}"

# 1. Helper function to find process PID listening on a port
get_port_pid() {
    local port="$1"
    local pid=""
    if command -v ss >/dev/null 2>&1; then
        pid=$(ss -tlnp "sport = :$port" 2>/dev/null | grep -oP 'pid=\K[0-9]+' | head -n1 || true)
    fi
    if [[ -z "$pid" ]] && command -v fuser >/dev/null 2>&1; then
        pid=$(fuser "$port/tcp" 2>/dev/null | awk '{print $1}' || true)
    fi
    echo "$pid"
}

# 2. Check for optional --stop or --kill flag
if [[ "$1" == "--stop" || "$1" == "--kill" || "$1" == "--restart" ]]; then
    echo -e "${YELLOW}[!] Terminating any active processes on ports $LARAVEL_PORT and $NEXT_PORT...${NC}"
    for p in $LARAVEL_PORT $NEXT_PORT; do
        pid=$(get_port_pid "$p")
        if [[ -n "$pid" ]]; then
            echo -e "    Terminating PID $pid listening on port $p..."
            kill -15 "$pid" 2>/dev/null || true
            sleep 1
            kill -9 "$pid" 2>/dev/null || true
        fi
    done
    echo -e "${GREEN}[✓] Ports cleared.${NC}"
    if [[ "$1" == "--stop" || "$1" == "--kill" ]]; then
        exit 0
    fi
fi

# 3. Check for Port Conflicts
has_conflict=0

check_port_conflict() {
    local port="$1"
    local service_name="$2"
    local pid
    pid=$(get_port_pid "$port")

    if [[ -n "$pid" ]]; then
        local proc_info
        proc_info=$(ps -p "$pid" -o comm= 2>/dev/null || echo "unknown")
        echo -e "${RED}[PORT CONFLICT ERROR]${NC} Port ${YELLOW}$port${NC} (${service_name}) is already in use by process PID ${YELLOW}$pid${NC} (${proc_info})."
        echo -e "  To resolve:"
        echo -e "    1. Stop the conflicting process: ${CYAN}kill -9 $pid${NC}"
        echo -e "    2. Or restart cleanly with:      ${CYAN}./dev.sh --restart${NC}\n"
        has_conflict=1
    fi
}

check_port_conflict "$LARAVEL_PORT" "Laravel Backend"
check_port_conflict "$NEXT_PORT" "Next.js Frontend"

if [[ "$has_conflict" -eq 1 ]]; then
    echo -e "${RED}[ABORTED] Cannot start development server due to port conflicts.${NC}"
    exit 1
fi

# 4. Verify & Align Environment Configuration
echo -e "${BLUE}[*] Checking environment configuration...${NC}"

if [[ ! -f "$ROOT_DIR/.env" ]]; then
    echo -e "    ${YELLOW}Creating .env from .env.example...${NC}"
    cp "$ROOT_DIR/.env.example" "$ROOT_DIR/.env"
    php "$ROOT_DIR/artisan" key:generate --force
fi

# Ensure FRONTEND_URL is configured in root .env
if ! grep -q "^FRONTEND_URL=" "$ROOT_DIR/.env"; then
    echo -e "    Adding FRONTEND_URL to root .env..."
    echo "FRONTEND_URL=http://localhost:3000" >> "$ROOT_DIR/.env"
fi

# Ensure Next.js .env.local exists and is configured
if [[ ! -f "$TEMPLET_DIR/.env.local" ]]; then
    echo -e "    ${YELLOW}Creating templet/.env.local...${NC}"
    cat << 'EOF' > "$TEMPLET_DIR/.env.local"
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
BACKEND_INTERNAL_URL=http://localhost:8000
LARAVEL_API_URL=http://127.0.0.1:8000/api
MAX_UPLOAD_PAYLOAD_BYTES=524288000
EOF
fi

echo -e "    ${GREEN}[✓] Environment configured properly.${NC}"

# 5. Trap Exit Signals to Gracefully Kill Child Processes
LARAVEL_PID=""
NEXT_PID=""

cleanup() {
    echo -e "\n${YELLOW}[!] Shutting down development servers...${NC}"
    if [[ -n "$LARAVEL_PID" ]] && kill -0 "$LARAVEL_PID" 2>/dev/null; then
        echo -e "    Stopping Laravel backend (PID $LARAVEL_PID)..."
        kill -15 "$LARAVEL_PID" 2>/dev/null || true
    fi
    if [[ -n "$NEXT_PID" ]] && kill -0 "$NEXT_PID" 2>/dev/null; then
        echo -e "    Stopping Next.js frontend (PID $NEXT_PID)..."
        kill -15 "$NEXT_PID" 2>/dev/null || true
    fi
    wait "$LARAVEL_PID" 2>/dev/null || true
    wait "$NEXT_PID" 2>/dev/null || true
    echo -e "${GREEN}[✓] All development processes stopped cleanly.${NC}"
}

trap cleanup SIGINT SIGTERM EXIT

# 6. Start Services
echo -e "\n${GREEN}[1/2] Starting Laravel backend on http://127.0.0.1:8000 ...${NC}"
php "$ROOT_DIR/artisan" serve --host=0.0.0.0 --port="$LARAVEL_PORT" &
LARAVEL_PID=$!

echo -e "${GREEN}[2/2] Starting Next.js frontend on http://localhost:3000 ...${NC}"
(cd "$TEMPLET_DIR" && npm run dev -- -p "$NEXT_PORT") &
NEXT_PID=$!

sleep 2

echo -e "\n${GREEN}==============================================================================${NC}"
echo -e "${GREEN}  ✓ Development environment is READY!                                        ${NC}"
echo -e "  - ${CYAN}Frontend URL (Primary):${NC}  http://localhost:3000"
echo -e "  - ${CYAN}Backend URL (API/CAD):${NC}   http://localhost:8000"
echo -e "  - ${CYAN}Browser Entry Point:${NC}     Opening http://localhost:8000 redirects to Next.js"
echo -e "${GREEN}==============================================================================${NC}"
echo -e "${YELLOW}Press [Ctrl+C] to stop all services.${NC}\n"

# Wait for any child process to exit
wait -n "$LARAVEL_PID" "$NEXT_PID"

#!/usr/bin/env bash
# ==============================================================================
# Landscape Technical Office Academy — One-Command Development Startup
# Runs: Laravel 13 (port 8000) & Next.js 16 (port 3000)
# ==============================================================================

set -eo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TEMPLET_DIR="$ROOT_DIR/templet"
RUNTIME_DIR="$ROOT_DIR/.dev-runtime"
PID_FILE="$RUNTIME_DIR/pids"

LARAVEL_PORT=8000
NEXT_PORT=3000

# Color definitions
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

mkdir -p "$RUNTIME_DIR"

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

# 2. Helper function to terminate a process and all its children cleanly
terminate_process_tree() {
    local target_pid="$1"
    local sig="${2:-15}" # Default SIGTERM

    if [[ -z "$target_pid" ]] || ! kill -0 "$target_pid" 2>/dev/null; then
        return 0
    fi

    # Recursively find child processes
    local children
    children=$(pgrep -P "$target_pid" 2>/dev/null || true)
    for child in $children; do
        terminate_process_tree "$child" "$sig"
    done

    kill -"$sig" "$target_pid" 2>/dev/null || true
}

# Helper to stop only recorded runtime processes
stop_recorded_processes() {
    if [[ -f "$PID_FILE" ]]; then
        local pids
        pids=$(cat "$PID_FILE" 2>/dev/null || true)
        if [[ -n "$pids" ]]; then
            echo -e "${YELLOW}[!] Terminating active dev processes (PIDs: $pids)...${NC}"
            for p in $pids; do
                terminate_process_tree "$p" 15
            done
            sleep 1
            # Force kill any lingering processes from recorded tree
            for p in $pids; do
                terminate_process_tree "$p" 9
            done
            rm -f "$PID_FILE"
            echo -e "${GREEN}[✓] Dev processes terminated.${NC}"
            return 0
        fi
    fi
    return 1
}

# 3. Handle --stop, --kill, or --restart flags
if [[ "$1" == "--stop" || "$1" == "--kill" || "$1" == "--restart" ]]; then
    stopped=0
    if stop_recorded_processes; then
        stopped=1
    fi

    # Fallback only if no recorded file was found
    if [[ "$stopped" -eq 0 ]]; then
        for p in $LARAVEL_PORT $NEXT_PORT; do
            pid=$(get_port_pid "$p")
            if [[ -n "$pid" ]]; then
                echo -e "    Terminating PID $pid listening on port $p..."
                terminate_process_tree "$pid" 15
                sleep 1
                terminate_process_tree "$pid" 9
            fi
        done
        echo -e "${GREEN}[✓] Ports cleared.${NC}"
    fi

    if [[ "$1" == "--stop" || "$1" == "--kill" ]]; then
        exit 0
    fi
fi

echo -e "${CYAN}==============================================================================${NC}"
echo -e "${CYAN}     Landscape Technical Office Academy — Development Environment            ${NC}"
echo -e "${CYAN}==============================================================================${NC}"

# 4. Check for Port Conflicts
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

# 5. Verify & Align Environment Configuration
echo -e "${BLUE}[*] Checking environment configuration...${NC}"

if [[ ! -f "$ROOT_DIR/.env" ]]; then
    echo -e "    ${YELLOW}Creating .env from .env.example...${NC}"
    cp "$ROOT_DIR/.env.example" "$ROOT_DIR/.env"
    php "$ROOT_DIR/artisan" key:generate --force
fi

if ! grep -q "^FRONTEND_URL=" "$ROOT_DIR/.env"; then
    echo -e "    Adding FRONTEND_URL to root .env..."
    echo "FRONTEND_URL=http://localhost:3000" >> "$ROOT_DIR/.env"
fi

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

# 6. Trap Exit Signals to Gracefully Kill ONLY its Own Processes
LARAVEL_PID=""
NEXT_PID=""
QUEUE_PID=""

cleanup() {
    # Disable trap to avoid recursive calls
    trap - SIGINT SIGTERM EXIT
    echo -e "\n${YELLOW}[!] Shutting down development servers...${NC}"

    if [[ -n "$LARAVEL_PID" ]]; then
        echo -e "    Stopping Laravel backend (PID $LARAVEL_PID and children)..."
        terminate_process_tree "$LARAVEL_PID" 15
    fi

    if [[ -n "$NEXT_PID" ]]; then
        echo -e "    Stopping Next.js frontend (PID $NEXT_PID and children)..."
        terminate_process_tree "$NEXT_PID" 15
    fi

    if [[ -n "$QUEUE_PID" ]]; then
        echo -e "    Stopping queue worker (PID $QUEUE_PID and children)..."
        terminate_process_tree "$QUEUE_PID" 15
    fi

    sleep 1

    # Force kill if still responding
    if [[ -n "$LARAVEL_PID" ]]; then terminate_process_tree "$LARAVEL_PID" 9; fi
    if [[ -n "$NEXT_PID" ]]; then terminate_process_tree "$NEXT_PID" 9; fi
    if [[ -n "$QUEUE_PID" ]]; then terminate_process_tree "$QUEUE_PID" 9; fi

    rm -f "$PID_FILE"
    echo -e "${GREEN}[✓] All development processes stopped cleanly.${NC}"
}

trap cleanup SIGINT SIGTERM EXIT

# 7. Start Services
echo -e "\n${GREEN}[1/2] Starting Laravel backend on http://127.0.0.1:8000 ...${NC}"
php "$ROOT_DIR/artisan" serve --host=0.0.0.0 --port="$LARAVEL_PORT" &
LARAVEL_PID=$!

echo -e "${GREEN}[2/2] Starting Next.js frontend on http://localhost:3000 ...${NC}"
(cd "$TEMPLET_DIR" && npm run dev -- -p "$NEXT_PORT") &
NEXT_PID=$!

# Certificate PDFs are generated asynchronously by the existing database queue.
# The worker runs alongside the two servers so the claim flow completes locally.
if [[ "${1:-}" != "--no-queue" ]]; then
    echo -e "${GREEN}[+] Starting queue worker (certificate PDF generation)...${NC}"
    (cd "$ROOT_DIR" && php artisan queue:work --tries=3 --timeout=120 --sleep=2 >> "$RUNTIME_DIR/queue-worker.log" 2>&1) &
    QUEUE_PID=$!
fi

# Record PIDs of our own processes only
echo "$LARAVEL_PID $NEXT_PID $QUEUE_PID" > "$PID_FILE"

# 8. Wait & Poll for Services Readiness
echo -e "${BLUE}[*] Waiting for services to become ready...${NC}"
backend_ready=0
frontend_ready=0

for i in {1..15}; do
    if [[ "$backend_ready" -eq 0 ]] && curl -sI "http://127.0.0.1:$LARAVEL_PORT/" >/dev/null 2>&1; then
        backend_ready=1
    fi
    if [[ "$frontend_ready" -eq 0 ]] && curl -sI "http://127.0.0.1:$NEXT_PORT/" >/dev/null 2>&1; then
        frontend_ready=1
    fi
    if [[ "$backend_ready" -eq 1 && "$frontend_ready" -eq 1 ]]; then
        break
    fi
    sleep 1
done

# 9. Warm up the primary routes in the background.
# In development Next.js compiles every route on its first request, which costs
# several seconds per page on this machine. Requesting the main navigation routes
# once at startup keeps the first click on each page fast. Failures are ignored:
# this only fills the compiler cache, it never affects the app itself.
WARMUP_ROUTES=(
    "/"
    "/about"
    "/training"
    "/gallery"
    "/portfolio"
    "/course-list"
    "/contact"
    "/certificates/verify"
    "/admin/academy"
    "/admin/academy/courses"
    "/admin/academy/certificates"
    "/admin/academy/tools"
    "/signin"
    "/signup"
    "/tools"
    "/tools/autocad"
    "/tools/sketchup"
    "/tools/3ds-max"
    "/user/dashboard"
    "/user/profile"
    "/user/certificates"
)

warmup_routes() {
    for route in "${WARMUP_ROUTES[@]}"; do
        curl -s -o /dev/null --max-time 90 "http://127.0.0.1:$NEXT_PORT$route" || true
    done
}

if [[ "${1:-}" != "--no-warmup" ]]; then
    echo -e "${BLUE}[*] Warming up main routes in the background (first compile of each page is the slow part)...${NC}"
    warmup_routes >/dev/null 2>&1 &
fi

echo -e "\n${GREEN}==============================================================================${NC}"
echo -e "${GREEN}  ✓ Development environment is READY!                                        ${NC}"
echo -e "  - ${CYAN}Frontend URL (Primary):${NC}  http://localhost:3000"
echo -e "  - ${CYAN}Backend URL (API/CAD):${NC}   http://localhost:8000"
echo -e "  - ${CYAN}Browser Entry Point:${NC}     Opening http://localhost:8000 redirects to Next.js"
echo -e "  - ${CYAN}Recorded PIDs:${NC}           Laravel: $LARAVEL_PID, Next.js: $NEXT_PID, Queue: ${QUEUE_PID:-disabled}"
echo -e "${GREEN}==============================================================================${NC}"
echo -e "${YELLOW}Press [Ctrl+C] or run './dev.sh --stop' to stop development services.${NC}\n"

# Wait for either child process to exit
wait -n "$LARAVEL_PID" "$NEXT_PID" || true

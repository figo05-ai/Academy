<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\V1\StoreInvitationLinkRequest;
use App\Http\Requests\V1\UpdateInvitationLinkRequest;
use App\Http\Resources\V1\RoundInvitationLinkResource;
use App\Models\Round;
use App\Models\RoundInvitationLink;
use App\Services\InvitationLinkService;
use Carbon\Carbon;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Gate;

class RoundInvitationLinkController extends Controller
{
    public function __construct(
        protected InvitationLinkService $linkService
    ) {}

    /**
     * List all invitation links for a round.
     */
    public function index(Round $round): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', [RoundInvitationLink::class, $round]);

        $links = $round->invitationLinks()
            ->latest()
            ->get();

        return RoundInvitationLinkResource::collection($links);
    }

    /**
     * Create an invitation link for a round.
     * Returns raw token once in response.
     */
    public function store(StoreInvitationLinkRequest $request, Round $round): JsonResponse
    {
        Gate::authorize('create', [RoundInvitationLink::class, $round]);

        try {
            $result = $this->linkService->createLink(
                $request->user(),
                $round,
                $request->validated()
            );

            /** @var RoundInvitationLink $link */
            $link = $result['link'];
            $link->raw_token = $result['raw_token'];

            return (new RoundInvitationLinkResource($link))
                ->response()
                ->setStatusCode(201);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Show an invitation link by UUID.
     */
    public function show(RoundInvitationLink $link): RoundInvitationLinkResource
    {
        Gate::authorize('view', $link);

        return new RoundInvitationLinkResource($link->load('round'));
    }

    /**
     * Update an invitation link (e.g. name, max_uses, expires_at).
     */
    public function update(UpdateInvitationLinkRequest $request, RoundInvitationLink $link): JsonResponse
    {
        Gate::authorize('update', $link);

        try {
            $data = $request->validated();
            $maxUses = isset($data['max_uses']) ? (int) $data['max_uses'] : $link->max_uses;
            $name = array_key_exists('name', $data) ? $data['name'] : $link->name;

            $updated = $this->linkService->updateUsageLimit(
                $request->user(),
                $link,
                $maxUses,
                $name
            );

            if (! empty($data['expires_at'])) {
                $updated->expires_at = Carbon::parse($data['expires_at'], InvitationLinkService::BUSINESS_TIMEZONE);
                $updated->save();
            }

            return (new RoundInvitationLinkResource($updated->load('round')))
                ->response()
                ->setStatusCode(200);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Suspend an invitation link.
     */
    public function suspend(Request $request, RoundInvitationLink $link): JsonResponse
    {
        Gate::authorize('suspend', $link);

        try {
            $suspended = $this->linkService->suspendLink($request->user(), $link);

            return (new RoundInvitationLinkResource($suspended->load('round')))
                ->response()
                ->setStatusCode(200);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Reactivate a suspended invitation link.
     */
    public function reactivate(Request $request, RoundInvitationLink $link): JsonResponse
    {
        Gate::authorize('reactivate', $link);

        try {
            $reactivated = $this->linkService->reactivateLink($request->user(), $link);

            return (new RoundInvitationLinkResource($reactivated->load('round')))
                ->response()
                ->setStatusCode(200);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Revoke an invitation link permanently.
     */
    public function revoke(Request $request, RoundInvitationLink $link): JsonResponse
    {
        Gate::authorize('revoke', $link);

        try {
            $revoked = $this->linkService->revokeLink($request->user(), $link);

            return (new RoundInvitationLinkResource($revoked->load('round')))
                ->response()
                ->setStatusCode(200);
        } catch (Exception $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Generate detailed usage report for an invitation link.
     */
    public function report(RoundInvitationLink $link): JsonResponse
    {
        Gate::authorize('view', $link);

        $report = $this->linkService->getLinkUsageReport($link);

        return response()->json([
            'report' => $report,
        ], 200);
    }
}

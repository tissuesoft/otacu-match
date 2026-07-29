import { NextResponse } from "next/server";
import type { MeetingPurpose, TasteOpenness } from "@/lib/constants";
import {
  GROUP_MAX_SIZE,
  GROUP_MIN_ACCEPT,
  GROUP_MIN_SIZE,
} from "@/lib/constants";
import {
  asChatModeList,
  asOpennessList,
  opennessCompatible,
} from "@/lib/matching/score";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: queue } = await supabase
    .from("group_queue")
    .select("*")
    .eq("profile_id", user.id)
    .eq("status", "waiting")
    .maybeSingle();

  const { data: proposals } = await supabase
    .from("group_proposal_members")
    .select(
      "status, proposal_id, group_proposals(id, status, purpose, created_at, conversation_id)",
    )
    .eq("profile_id", user.id)
    .eq("status", "pending");

  return NextResponse.json({ queue, proposals: proposals ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const action = body.action as string;

  if (action === "join") {
    return joinQueue(supabase, user.id, body.purpose as MeetingPurpose);
  }
  if (action === "leave") {
    return leaveQueue(supabase, user.id);
  }
  if (action === "respond") {
    return respondProposal(
      supabase,
      user.id,
      body.proposalId as string,
      body.accept as boolean,
    );
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

async function joinQueue(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
  purpose: MeetingPurpose,
) {
  if (!purpose || purpose === "dating") {
    return NextResponse.json(
      { error: "그룹은 연애 목적을 지원하지 않습니다." },
      { status: 400 },
    );
  }

  const { data: me } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (!me?.onboarding_completed) {
    return NextResponse.json({ error: "온보딩 필요" }, { status: 403 });
  }
  const myModes = asChatModeList(me.chat_modes);
  if (!myModes.includes("group")) {
    return NextResponse.json(
      { error: "그룹 대화를 선택하지 않은 계정은 그룹에 참가할 수 없습니다." },
      { status: 400 },
    );
  }

  const myOpenness = asOpennessList(me.taste_opennesses);
  const primaryOpenness = myOpenness[0] ?? "balanced";

  await supabase
    .from("group_queue")
    .update({ status: "cancelled" })
    .eq("profile_id", userId)
    .eq("status", "waiting");

  const { data: entry, error } = await supabase
    .from("group_queue")
    .insert({
      profile_id: userId,
      purpose,
      region: me.region,
      taste_openness: primaryOpenness,
      status: "waiting",
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await tryFormProposal(supabase, purpose, me.region, myOpenness);

  return NextResponse.json({ queue: entry });
}

async function leaveQueue(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
) {
  await supabase
    .from("group_queue")
    .update({ status: "cancelled" })
    .eq("profile_id", userId)
    .eq("status", "waiting");
  return NextResponse.json({ ok: true });
}

async function tryFormProposal(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  purpose: MeetingPurpose,
  region: string | null,
  openness: TasteOpenness[],
) {
  const { data: waiting } = await supabase
    .from("group_queue")
    .select("*")
    .eq("status", "waiting")
    .eq("purpose", purpose)
    .order("created_at", { ascending: true })
    .limit(20);

  if (!waiting || waiting.length < GROUP_MIN_SIZE) return;

  const pool = waiting.filter(
    (w: { taste_openness: TasteOpenness; region: string | null }) =>
      opennessCompatible(openness, w.taste_openness) &&
      (!region ||
        !w.region ||
        region === w.region ||
        region.split(" ")[0] === w.region.split(" ")[0]),
  );

  if (pool.length < GROUP_MIN_SIZE) return;

  const selected = pool.slice(0, GROUP_MAX_SIZE);
  if (selected.length < GROUP_MIN_SIZE) return;

  const { data: proposal, error } = await supabase
    .from("group_proposals")
    .insert({ purpose, status: "pending" })
    .select("*")
    .single();

  if (error || !proposal) return;

  await supabase.from("group_proposal_members").insert(
    selected.map((s: { profile_id: string }) => ({
      proposal_id: proposal.id,
      profile_id: s.profile_id,
      status: "pending",
    })),
  );

  await supabase
    .from("group_queue")
    .update({ status: "matched" })
    .in(
      "id",
      selected.map((s: { id: string }) => s.id),
    );
}

async function respondProposal(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
  proposalId: string,
  accept: boolean,
) {
  const { error } = await supabase
    .from("group_proposal_members")
    .update({ status: accept ? "accepted" : "declined" })
    .eq("proposal_id", proposalId)
    .eq("profile_id", userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (!accept) {
    await supabase
      .from("group_proposals")
      .update({ status: "cancelled" })
      .eq("id", proposalId);
    return NextResponse.json({ ok: true, formed: false });
  }

  const { data: members } = await supabase
    .from("group_proposal_members")
    .select("*")
    .eq("proposal_id", proposalId);

  const accepted = (members ?? []).filter(
    (m: { status: string }) => m.status === "accepted",
  );
  const declined = (members ?? []).filter(
    (m: { status: string }) => m.status === "declined",
  );

  if (declined.length > 0) {
    return NextResponse.json({ ok: true, formed: false });
  }

  if (accepted.length < GROUP_MIN_ACCEPT) {
    return NextResponse.json({ ok: true, formed: false });
  }

  const { data: proposal } = await supabase
    .from("group_proposals")
    .select("*")
    .eq("id", proposalId)
    .single();

  if (!proposal || proposal.status === "formed") {
    return NextResponse.json({
      ok: true,
      formed: true,
      conversationId: proposal?.conversation_id,
    });
  }

  const memberIds = accepted.map((m: { profile_id: string }) => m.profile_id);
  const finalIds = memberIds.slice(0, GROUP_MAX_SIZE);

  const { data: conv, error: convErr } = await supabase
    .from("conversations")
    .insert({ type: "group", purpose: proposal.purpose })
    .select("id")
    .single();

  if (convErr || !conv) {
    return NextResponse.json(
      { error: convErr?.message ?? "그룹방 생성 실패" },
      { status: 500 },
    );
  }

  await supabase.from("conversation_members").insert(
    finalIds.map((id: string) => ({
      conversation_id: conv.id,
      profile_id: id,
    })),
  );

  await supabase
    .from("group_proposals")
    .update({ status: "formed", conversation_id: conv.id })
    .eq("id", proposalId);

  return NextResponse.json({
    ok: true,
    formed: true,
    conversationId: conv.id,
  });
}

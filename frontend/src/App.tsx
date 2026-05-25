import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow } from "./utils";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "createQuest", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "description", type: "string" }, { name: "xpReward", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "completeQuest", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getQuest", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "title", type: "string" }, { name: "description", type: "string" }, { name: "xpReward", type: "uint256" }, { name: "completions", type: "uint256" }, { name: "active", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyQuests", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "xp", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "level", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "hasDone", type: "function", stateMutability: "view", inputs: [{ name: "", type: "uint256" }, { name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalQuests", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#fbbf24";

function QuestCard({ id, address, onRefetch }: { id: bigint; address?: string; onRefetch: () => void }) {
  const { data: quest } = useReadContract({ address: ADDR, abi: ABI, functionName: "getQuest", args: [id] });
  const { data: done } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasDone", args: id !== undefined && address ? [id, address as `0x${string}`] : undefined, query: { enabled: !!address } });
  const { writeContract, isPending } = useWriteContract();
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  useEffect(() => { if (isSuccess) { onRefetch(); } }, [isSuccess]);
  if (!quest) return null;
  const q = quest as any;

  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 10, borderLeft: `3px solid ${done ? "#4ade80" : q.active ? ACCENT : "#64748b"}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 14, color: "#e2e8f0", fontWeight: 600 }}>{q.title}</span>
        <span style={{ fontSize: 12, color: ACCENT, fontWeight: 700 }}>+{q.xpReward.toString()} XP</span>
      </div>
      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 8 }}>{q.description}</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 11, color: "#64748b" }}>{q.completions.toString()} completions • {formatDistanceToNow(Number(q.createdAt))}</span>
        {done ? (
          <span style={{ fontSize: 12, color: "#4ade80", fontWeight: 700 }}>✅ Done</span>
        ) : address && q.active ? (
          <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "completeQuest", args: [id] }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ padding: "5px 14px", background: ACCENT, color: "#000", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>
            {isPending ? "..." : "Complete"}
          </button>
        ) : !q.active ? <span style={{ fontSize: 11, color: "#64748b" }}>Inactive</span> : null}
      </div>
    </div>
  );
}

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"quests" | "create">("quests");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [xpReward, setXpReward] = useState(10);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalQuests" });
  const { data: myXp } = useReadContract({ address: ADDR, abi: ABI, functionName: "xp", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: myLevel } = useReadContract({ address: ADDR, abi: ABI, functionName: "level", args: address ? [address] : undefined, query: { enabled: !!address } });

  useEffect(() => { if (isSuccess) { refetch(); setTitle(""); setDesc(""); setTxHash(undefined); setTab("quests"); } }, [isSuccess]);

  const totalNum = Number(total ?? 0);
  const questIds = Array.from({ length: totalNum }, (_, i) => BigInt(i));

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>📜 QuestLog</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{totalNum} quests available</div>
          </div>
          <ConnectButton />
        </div>

        {/* Player stats */}
        {address && (
          <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
            <div style={{ flex: 1, background: "#1e293b", borderRadius: 10, padding: "12px 14px", textAlign: "center" }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>Lv.{myLevel?.toString() ?? "0"}</div>
              <div style={{ fontSize: 11, color: "#64748b" }}>Level</div>
            </div>
            <div style={{ flex: 2, background: "#1e293b", borderRadius: 10, padding: "12px 14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 12, color: "#94a3b8" }}>XP</span>
                <span style={{ fontSize: 12, color: ACCENT, fontWeight: 700 }}>{myXp?.toString() ?? "0"} / {(Number(myLevel ?? 0) + 1) * 100}</span>
              </div>
              <div style={{ background: "#334155", borderRadius: 4, height: 8 }}>
                <div style={{ width: `${Math.min((Number(myXp ?? 0) % 100), 100)}%`, height: "100%", background: ACCENT, borderRadius: 4 }} />
              </div>
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["quests", "create"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#000" : "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "quests" ? "Available Quests" : "Create Quest"}
            </button>
          ))}
        </div>

        {tab === "quests" && (
          questIds.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No quests yet.</div> :
            questIds.map(id => <QuestCard key={id.toString()} id={id} address={address} onRefetch={refetch} />)
        )}

        {tab === "create" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>Only contract owner can create quests</div>
                <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Quest title..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                <textarea value={desc} onChange={e => setDesc(e.target.value)} placeholder="Quest description..." rows={2} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", marginBottom: 10 }} />
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 4 }}>XP Reward: <span style={{ color: ACCENT }}>{xpReward} XP</span></div>
                  <input type="range" min={5} max={500} step={5} value={xpReward} onChange={e => setXpReward(Number(e.target.value))} style={{ width: "100%", accentColor: ACCENT }} />
                </div>
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "createQuest", args: [title, desc, BigInt(xpReward)] }, { onSuccess: h => setTxHash(h) })} disabled={!title || isPending} style={{ width: "100%", padding: 12, background: title ? ACCENT : "#334155", color: "#000", border: "none", borderRadius: 8, cursor: title ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Creating..." : isSuccess ? "✅ Quest Created!" : "📜 Create Quest"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

"use no memo";
import { group, type Customer, type Group } from "@/core/data/shop";

/** The customer's group names as muted chips. */
export default function GroupChips({ c }: { c: Pick<Customer, "groups"> }) {
  const gs = (c.groups || []).map(group).filter((g): g is Group => !!g);
  return <>{gs.map((g, i) => <span key={g.id}>{i > 0 && " "}<span className="chip chip-muted">{g.name}</span></span>)}</>;
}

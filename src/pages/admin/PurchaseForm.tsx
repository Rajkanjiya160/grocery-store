import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { loc } from "@/utils/localized";

type Item = {
  variant_id: string;
  quantity: string;
  purchase_price: string;
  batch_no: string;
  expiry_date: string;
};
const blank: Item = {
  variant_id: "",
  quantity: "",
  purchase_price: "",
  batch_no: "",
  expiry_date: "",
};
const box = "w-full rounded-lg border px-3 py-2";

export default function PurchaseForm() {
  const { id } = useParams();
  const isNew = !id;
  const nav = useNavigate();
  const qc = useQueryClient();
  const { t, i18n } = useTranslation("admin");
  const [supplier, setSupplier] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState("DRAFT");
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<Item[]>([{ ...blank }]);
  const [msg, setMsg] = useState("");
  const [pay, setPay] = useState("");
  const [payNote, setPayNote] = useState("");
  const locked = status !== "DRAFT";

  const { data: sups = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () =>
      (
        await supabase
          .from("suppliers")
          .select("id,name")
          .eq("is_active", true)
          .order("name")
      ).data ?? [],
  });
  const { data: variants = [] } = useQuery({
    queryKey: ["variant-options"],
    queryFn: async () =>
      ((
        await supabase
          .from("product_variants")
          .select("id,label,label_gu,products(name,name_gu)")
          .eq("is_active", true)
      ).data as any[]) ?? [],
  });
  const { data: payments = [] } = useQuery({
    queryKey: ["po-payments", id],
    enabled: !isNew,
    queryFn: async () =>
      ((
        await supabase
          .from("supplier_payments")
          .select("*")
          .eq("purchase_id", id!)
          .order("paid_on")
      ).data as any[]) ?? [],
  });

  useEffect(() => {
    if (isNew) return;
    (async () => {
      const { data: po } = await supabase
        .from("purchase_orders")
        .select("*, purchase_items(*)")
        .eq("id", id!)
        .single();
      if (!po) return;
      setSupplier(po.supplier_id);
      setDate(po.purchase_date);
      setStatus(po.status);
      setTotal(Number(po.total));
      const its = po.purchase_items.map((i: any) => ({
        variant_id: i.variant_id,
        quantity: String(i.quantity),
        purchase_price: String(i.purchase_price),
        batch_no: i.batch_no ?? "",
        expiry_date: i.expiry_date ?? "",
      }));
      setItems(its.length ? its : [{ ...blank }]);
    })();
  }, [id, isNew]);

  const upd = (i: number, k: keyof Item, v: string) =>
    setItems(items.map((x, n) => (n === i ? { ...x, [k]: v } : x)));
  const draftTotal = items.reduce(
    (s, x) => s + (Number(x.quantity) || 0) * (Number(x.purchase_price) || 0),
    0,
  );

  const save = async (thenConfirm: boolean) => {
    setMsg("");
    const valid = items.filter((x) => x.variant_id);
    if (
      !supplier ||
      valid.length === 0 ||
      valid.some((x) => !(Number(x.quantity) > 0) || x.purchase_price === "")
    )
      return setMsg("saveFailed");
    let poId = id;
    if (isNew) {
      const { data, error } = await supabase
        .from("purchase_orders")
        .insert({ supplier_id: supplier, purchase_date: date })
        .select("id")
        .single();
      if (error || !data) return setMsg("saveFailed");
      poId = data.id;
    } else {
      const { error } = await supabase
        .from("purchase_orders")
        .update({ supplier_id: supplier, purchase_date: date })
        .eq("id", poId!);
      if (error) return setMsg("saveFailed");
      await supabase.from("purchase_items").delete().eq("purchase_id", poId!);
    }
    const rows = valid.map((x) => ({
      purchase_id: poId,
      variant_id: x.variant_id,
      quantity: Number(x.quantity),
      purchase_price: Number(x.purchase_price),
      batch_no: x.batch_no || null,
      expiry_date: x.expiry_date || null,
    }));
    const { error: ie } = await supabase.from("purchase_items").insert(rows);
    if (ie) return setMsg("saveFailed");
    if (thenConfirm) {
      const { error: ce } = await supabase.rpc("confirm_purchase", {
        p_id: poId,
      });
      if (ce) return setMsg("saveFailed");
      qc.invalidateQueries({ queryKey: ["inventory"] });
    }
    qc.invalidateQueries({ queryKey: ["purchases"] });
    nav(
      thenConfirm || isNew ? `/admin/purchases/${poId}` : "/admin/purchases",
      { replace: true },
    );
    if (!isNew) setMsg("saved");
  };

  const delPurchase = async () => {
    if (!confirm(t("deleteConfirm"))) return;
    const { error } = await supabase
      .from("purchase_orders")
      .delete()
      .eq("id", id!);
    if (error) return setMsg(error.code === "23503" ? "inUse" : "saveFailed");
    qc.invalidateQueries({ queryKey: ["purchases"] });
    nav("/admin/purchases");
  };

  const addPayment = async () => {
    const amount = Number(pay);
    if (!(amount > 0)) return;
    const { error } = await supabase.from("supplier_payments").insert({
      supplier_id: supplier,
      purchase_id: id,
      amount,
      note: payNote || null,
    });
    setMsg(error ? "saveFailed" : "saved");
    if (!error) {
      setPay("");
      setPayNote("");
      qc.invalidateQueries({ queryKey: ["po-payments", id] });
    }
  };
  const delPayment = async (pid: string) => {
    if (!confirm(t("deleteConfirm"))) return;
    await supabase.from("supplier_payments").delete().eq("id", pid);
    qc.invalidateQueries({ queryKey: ["po-payments", id] });
  };
  const paid = payments.reduce((s, p) => s + Number(p.amount), 0);

  return (
    <div className="max-w-4xl space-y-4">
      <Link
        to="/admin/purchases"
        className="inline-flex items-center text-sm text-gray-600"
      >
        ← {t("back")}
      </Link>
      <h1 className="text-xl font-semibold">
        {isNew ? t("addNew") : t("purchases")}{" "}
        {!isNew && `(${status === "DRAFT" ? t("draft") : t("confirmed")})`}
      </h1>
      {locked && <p className="text-sm text-gray-600">{t("lockedPurchase")}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">
          {t("supplier")}
          <select
            disabled={locked}
            className={`${box} mt-1`}
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
          >
            <option value="">{t("none")}</option>
            {sups.map((s: any) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          {t("date")}
          <input
            disabled={locked}
            type="date"
            className={`${box} mt-1`}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
      </div>

      {items.map((x, i) => (
        <div
          key={i}
          className="grid gap-2 rounded-lg border p-3 sm:grid-cols-5"
        >
          <select
            disabled={locked}
            className={`${box} sm:col-span-2`}
            value={x.variant_id}
            onChange={(e) => upd(i, "variant_id", e.target.value)}
          >
            <option value="">{t("product")}</option>
            {variants.map((v: any) => (
              <option key={v.id} value={v.id}>
                {loc(i18n.language, v.products?.name, v.products?.name_gu)} -{" "}
                {loc(i18n.language, v.label, v.label_gu)}
              </option>
            ))}
          </select>
          <input
            disabled={locked}
            className={box}
            type="number"
            step="0.001"
            placeholder={t("qty")}
            value={x.quantity}
            onChange={(e) => upd(i, "quantity", e.target.value)}
          />
          <input
            disabled={locked}
            className={box}
            type="number"
            step="0.01"
            placeholder={t("purchasePrice")}
            value={x.purchase_price}
            onChange={(e) => upd(i, "purchase_price", e.target.value)}
          />
          <input
            disabled={locked}
            className={box}
            placeholder={t("batch")}
            value={x.batch_no}
            onChange={(e) => upd(i, "batch_no", e.target.value)}
          />
          <input
            disabled={locked}
            className={box}
            type="date"
            title={t("expiry")}
            value={x.expiry_date}
            onChange={(e) => upd(i, "expiry_date", e.target.value)}
          />
          {!locked && items.length > 1 && (
            <button
              type="button"
              className="text-left text-sm text-red-600 underline"
              onClick={() => setItems(items.filter((_, n) => n !== i))}
            >
              {t("remove")}
            </button>
          )}
        </div>
      ))}
      {!locked && (
        <button
          type="button"
          className="underline"
          onClick={() => setItems([...items, { ...blank }])}
        >
          + {t("addItem")}
        </button>
      )}
      <p className="font-medium">
        {t("total")}: ₹{locked ? total : draftTotal.toFixed(2)}
      </p>
      {msg && <p className="text-sm">{t(msg)}</p>}

      {!locked && (
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => save(false)}
            className="rounded-lg border px-4 py-2"
          >
            {t("saveDraft")}
          </button>
          <button
            onClick={() => {
              if (confirm(t("confirmPurchase") + "?")) save(true);
            }}
            className="rounded-lg bg-green-600 px-4 py-2 text-white"
          >
            {t("confirmPurchase")}
          </button>
          {!isNew && (
            <button onClick={delPurchase} className="text-red-600 underline">
              {t("delete")}
            </button>
          )}
        </div>
      )}

      {locked && (
        <div className="space-y-2 rounded-lg border p-3">
          <h2 className="font-semibold">{t("payments")}</h2>
          <p className="text-sm">
            {t("paidSoFar")}: ₹{paid} · {t("outstanding")}: ₹
            {(total - paid).toFixed(2)}
          </p>
          <ul className="text-sm">
            {payments.map((p) => (
              <li key={p.id} className="flex justify-between border-t py-1">
                <span>
                  {p.paid_on} · ₹{Number(p.amount)} {p.note && `· ${p.note}`}
                </span>
                <button
                  className="text-red-600 underline"
                  onClick={() => delPayment(p.id)}
                >
                  {t("delete")}
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <input
              className="rounded-lg border px-3 py-2"
              type="number"
              placeholder={t("amount")}
              value={pay}
              onChange={(e) => setPay(e.target.value)}
            />
            <input
              className="rounded-lg border px-3 py-2"
              placeholder={t("note")}
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
            />
            <button
              onClick={addPayment}
              className="rounded-lg bg-green-600 px-4 py-2 text-white"
            >
              {t("addPayment")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

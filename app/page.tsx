"use client";

import { useEffect, useRef, useState } from "react";
import {
  collection,
  getDocs,
  query,
  where,
  updateDoc,
  doc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

type Product = {
  id: string;
  name: string;
  price: number;
  image_url: string;
  description_short: string;
  description_long: string;
};

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<{ [key: string]: number }>({});
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [finalOrder, setFinalOrder] = useState<{
    items: { name: string; price: number; qty: number }[];
    total_amount: number;
    pickup_slot?: string;
  } | null>(null);
  const [hasExistingOrder, setHasExistingOrder] = useState(false);
  const [pickupSlot, setPickupSlot] = useState("");
  const [keepOldPickupSlot, setKeepOldPickupSlot] = useState(true);
  const [campaign, setCampaign] = useState<any>(null);
  const [expandedProductId, setExpandedProductId] = useState<string | null>(null);
  const [existingOrder, setExistingOrder] = useState<any>(null);

  const finalOrderRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const checkExistingOrder = async () => {
      if (!phone) {
        setHasExistingOrder(false);
        setExistingOrder(null);
        return;
      }

      const q = query(
        collection(db, "orders"),
        where("phone", "==", phone),
        where("status", "==", "pending")
      );

      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const firstDoc = querySnapshot.docs[0];
        setHasExistingOrder(true);
        setExistingOrder({
          id: firstDoc.id,
          ...firstDoc.data(),
        });

        const items = firstDoc.data().items || [];

        const newCart: { [key: string]: number } = {};

        items.forEach((item: any) => {
          newCart[item.product_id] = item.qty;
        });

        setCart(newCart);
      } else {
        setHasExistingOrder(false);
        setExistingOrder(null);
      }
    };

    checkExistingOrder();
  }, [phone]);

  useEffect(() => {
    const fetchProducts = async () => {
      const querySnapshot = await getDocs(collection(db, "products"));
      const productList: Product[] = querySnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...(doc.data() as Omit<Product, "id">),
        }))
        .filter((product: any) => product.is_active)
        .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0));

      setProducts(productList);
    };

    fetchProducts();
  }, []);

  useEffect(() => {
    const fetchCampaign = async () => {
      const querySnapshot = await getDocs(collection(db, "campaigns"));

      if (!querySnapshot.empty) {
        const firstDoc = querySnapshot.docs[0];
        setCampaign({
          id: firstDoc.id,
          ...firstDoc.data(),
        });
      }
    };

    fetchCampaign();
  }, []);

  const currentTotal = products.reduce(
    (sum, p) => sum + p.price * (cart[p.id] || 0),
    0
  );

  return (
    <main style={{ padding: "20px" }}>
      <div
        style={{
          marginBottom: "20px",
          padding: "15px",
          borderRadius: "10px",
          backgroundColor: "#f5f5f5",
        }}
      >
        <h1 style={{ fontSize: "22px", marginBottom: "10px" }}>
          🍱 本期團購｜{campaign?.title || ""}
        </h1>

        <p>📅 截單時間：{campaign?.deadline || ""}</p>
        <p>📍 取貨地點：{campaign?.pickupAddress || ""}</p>
      </div>

      {products.length === 0 ? (
        <div
          style={{
            padding: "20px",
            border: "1px solid #ddd",
            borderRadius: "10px",
            textAlign: "center",
            backgroundColor: "#fafafa",
          }}
        >
          目前尚無可訂購商品
        </div>
      ) : (
        products.map((product) => (
          <div
            key={product.id}
            style={{
              border: cart[product.id] > 0 ? "2px solid #222" : "1px solid #ddd",
              borderRadius: "10px",
              padding: "15px",
              marginBottom: "15px",
              backgroundColor: cart[product.id] > 0 ? "#fcfcfc" : "white",
            }}
          >
            <img
              src={product.image_url}
              alt={product.name}
              style={{
                width: "100%",
                height: "220px",
                objectFit: "cover",
                borderRadius: "8px",
              }}
            />

            <h2 style={{ marginTop: "10px" }}>{product.name}</h2>
            <p>{product.description_short}</p>

            <div style={{ marginTop: "10px" }}>
              <button
                onClick={() =>
                  setExpandedProductId(
                    expandedProductId === product.id ? null : product.id
                  )
                }
                style={{
                  fontSize: "14px",
                  color: "#007bff",
                  background: "none",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                }}
              >
                {expandedProductId === product.id ? "收起詳情 ▲" : "查看詳情 ▼"}
              </button>

              {expandedProductId === product.id && (
                <p style={{ marginTop: "8px", color: "#555" }}>
                  {product.description_long}
                </p>
              )}
            </div>

            <div
              style={{
                marginTop: "10px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <strong style={{ fontSize: "18px" }}>NT${product.price}</strong>

              <div>
                <button
                  onClick={() =>
                    setCart((prev) => ({
                      ...prev,
                      [product.id]: Math.max((prev[product.id] || 0) - 1, 0),
                    }))
                  }
                  style={{ padding: "5px 10px" }}
                >
                  -
                </button>

                <span style={{ margin: "0 10px" }}>
                  {cart[product.id] > 0 ? cart[product.id] : "尚未選擇"}
                </span>

                <button
                  onClick={() =>
                    setCart((prev) => ({
                      ...prev,
                      [product.id]: (prev[product.id] || 0) + 1,
                    }))
                  }
                  style={{ padding: "5px 10px" }}
                >
                  +
                </button>
              </div>
            </div>
          </div>
        ))
      )}

      <div
        style={{
          marginTop: "30px",
          padding: "18px",
          border: "2px solid #222",
          borderRadius: "12px",
          backgroundColor: "#fafafa",
          boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
        }}
      >
        <h2 style={{ fontSize: "20px", marginBottom: "12px" }}>🧾 目前訂單</h2>

        <div style={{ marginBottom: "12px" }}>
          <button
            onClick={() => {
              setCart({});
              setFinalOrder(null);
            }}
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              border: "1px solid #ccc",
              backgroundColor: "white",
              cursor: "pointer",
            }}
          >
            清空本次選擇
          </button>
        </div>

        {products.filter((p) => (cart[p.id] || 0) > 0).length === 0 ? (
          <p>尚未選擇商品</p>
        ) : (
          <>
            <ul>
              {products
                .filter((p) => (cart[p.id] || 0) > 0)
                .map((p) => (
                  <li key={p.id}>
                    {p.name} x {cart[p.id]} = NT${p.price * (cart[p.id] || 0)}
                  </li>
                ))}
            </ul>

            <p style={{ fontWeight: "bold", marginTop: "10px" }}>
              總金額：NT$
              {products.reduce(
                (sum, p) => sum + p.price * (cart[p.id] || 0),
                0
              )}
            </p>
          </>
        )}
      </div>

      {hasExistingOrder && (
        <div
          style={{
            marginTop: "20px",
            marginBottom: "15px",
            padding: "12px",
            borderRadius: "8px",
            backgroundColor: "#fff3cd",
            color: "#856404",
            border: "1px solid #ffeeba",
          }}
        >
          ⚠️ 您已有訂單，本次將以加購方式合併
        </div>
      )}

      {existingOrder && (
        <div
          style={{
            marginTop: "10px",
            marginBottom: "15px",
            padding: "12px",
            borderRadius: "8px",
            backgroundColor: "#f8f9fa",
            border: "1px solid #ddd",
          }}
        >
          <p style={{ fontWeight: "bold", marginBottom: "8px" }}>您目前的訂單</p>

          <ul style={{ paddingLeft: "20px", marginBottom: "8px" }}>
            {existingOrder.items?.map((item: any, index: number) => (
              <li key={index}>
                {item.name} x {item.qty}
              </li>
            ))}
          </ul>

          <p>取貨時段：{existingOrder.pickup_slot}</p>
          <p>總金額：NT${existingOrder.total_amount}</p>
        </div>
      )}

      {hasExistingOrder && (
        <div
          style={{
            marginTop: "10px",
            padding: "12px",
            border: "1px solid #ddd",
            borderRadius: "8px",
            backgroundColor: "#fafafa",
          }}
        >
          <p style={{ marginBottom: "10px" }}>取貨時段處理方式</p>

          <label style={{ display: "block", marginBottom: "8px" }}>
            <input
              type="radio"
              checked={keepOldPickupSlot === true}
              onChange={() => setKeepOldPickupSlot(true)}
            />
            保留原取貨時段
          </label>

          <label style={{ display: "block" }}>
            <input
              type="radio"
              checked={keepOldPickupSlot === false}
              onChange={() => setKeepOldPickupSlot(false)}
            />
            改為新的取貨時段
          </label>
        </div>
      )}

      <div style={{ marginTop: "20px" }}>
        <h2>訂購人資訊</h2>

        <div style={{ marginBottom: "10px" }}>
          <input
            type="text"
            placeholder="請輸入姓名"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            style={{
              width: "100%",
              padding: "10px",
              marginTop: "5px",
              borderRadius: "8px",
              border: "1px solid #ccc",
            }}
          />
        </div>

        <div>
          <input
            type="text"
            placeholder="請輸入手機號碼"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            style={{
              width: "100%",
              padding: "10px",
              marginTop: "5px",
              borderRadius: "8px",
              border: "1px solid #ccc",
            }}
          />
        </div>
      </div>

      {(!hasExistingOrder || keepOldPickupSlot === false) && (
        <div style={{ marginTop: "20px" }}>
          <h2>取貨時段</h2>

          <div style={{ marginTop: "10px" }}>
            {campaign?.pickupSlots?.map((slot: string) => (
              <label key={slot} style={{ display: "block", marginBottom: "8px" }}>
                <input
                  type="radio"
                  value={slot}
                  checked={pickupSlot === slot}
                  onChange={(e) => setPickupSlot(e.target.value)}
                />
                {slot}
              </label>
            ))}
          </div>
        </div>
      )}

      <button
        onClick={async () => {
          if (!customerName || !phone) {
            alert("請填寫姓名與手機");
            return;
          }

          if ((!hasExistingOrder || keepOldPickupSlot === false) && !pickupSlot) {
            alert("請選擇取貨時段");
            return;
          }

          const selectedItems = products
            .filter((p) => (cart[p.id] || 0) > 0)
            .map((p) => ({
              product_id: p.id,
              name: p.name,
              price: p.price,
              qty: cart[p.id],
            }));

          if (selectedItems.length === 0) {
            alert("請至少選擇一個商品");
            return;
          }

          const totalAmount = selectedItems.reduce(
            (sum, item) => sum + item.price * item.qty,
            0
          );

          // 🔥 先查是否已有訂單
          const q = query(
            collection(db, "orders"),
            where("phone", "==", phone),
            where("status", "==", "pending")
          );

          const querySnapshot = await getDocs(q);

          if (!querySnapshot.empty) {
            // 👉 有舊訂單 → 合併
            const docRef = querySnapshot.docs[0];
            const oldData = docRef.data();

            const oldItems = oldData.items || [];

            // 合併商品
            const mergedItems = [...oldItems];

            selectedItems.forEach((newItem) => {
              const existing = mergedItems.find(
                (i) => i.product_id === newItem.product_id
              );

              if (existing) {
                existing.qty += newItem.qty;
              } else {
                mergedItems.push(newItem);
              }
            });

            const newTotal = mergedItems.reduce(
              (sum, item) => sum + item.price * item.qty,
              0
            );

            const updateData: {
              items: typeof mergedItems;
              total_amount: number;
              pickup_slot?: string;
            } = {
              items: mergedItems,
              total_amount: newTotal,
            };

            if (keepOldPickupSlot === false) {
              updateData.pickup_slot = pickupSlot;
            }

            await updateDoc(doc(db, "orders", docRef.id), updateData);

            setFinalOrder({
              items: mergedItems,
              total_amount: newTotal,
              pickup_slot:
                keepOldPickupSlot === false
                  ? pickupSlot
                  : docRef.data().pickup_slot,
            });

            finalOrderRef.current?.scrollIntoView({ behavior: "smooth" });

            setCart({});
            setCustomerName("");
            setPhone("");

            alert("已加購並合併訂單！");
          } else {
            // 👉 沒有舊訂單 → 新增
            const { addDoc } = await import("firebase/firestore");

            await addDoc(collection(db, "orders"), {
              customer_name: customerName,
              phone,
              items: selectedItems,
              total_amount: totalAmount,
              status: "pending",
              created_at: new Date(),
              pickup_slot: pickupSlot,
            });

            setFinalOrder({
              items: selectedItems,
              total_amount: totalAmount,
              pickup_slot: pickupSlot,
            });

            finalOrderRef.current?.scrollIntoView({ behavior: "smooth" });

            setCart({});
            setCustomerName("");
            setPhone("");

            alert("訂單已送出！");
          }
        }}
        disabled={currentTotal === 0}
        style={{
          position: "fixed",
          bottom: "0",
          left: "0",
          width: "100%",
          padding: "15px",
          backgroundColor: currentTotal === 0 ? "#999" : "black",
          color: "white",
          borderRadius: "0",
          zIndex: 1000,
        }}
      >
        送出訂單（NT$
        {currentTotal}
        ）
      </button>

      {finalOrder && (
        <div
          ref={finalOrderRef}
          style={{
            marginTop: "20px",
            padding: "15px",
            border: "1px solid #4caf50",
            borderRadius: "10px",
            backgroundColor: "#f6fff6",
          }}
        >
          <h2>最新訂單結果</h2>
          <ul>
            {finalOrder.items.map((item, index) => (
              <li key={index}>
                {item.name} x {item.qty} = NT${item.price * item.qty}
              </li>
            ))}
          </ul>
          <p style={{ fontWeight: "bold", marginTop: "10px" }}>
            總金額：NT${finalOrder.total_amount}
          </p>

          <p style={{ marginTop: "8px" }}>
            取貨時段：{finalOrder.pickup_slot}
          </p>
        </div>
      )}

      <div style={{ height: "80px" }}></div>
    </main>
  );
}
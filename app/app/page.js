"use client";

import { useState } from "react";

export default function Home() {
  const [page, setPage] = useState("الرئيسية");
  const [tasks, setTasks] = useState([]);
  const [task, setTask] = useState("");
  const [camp, setCamp] = useState("");

  const completed = tasks.filter(t => t.done).length;

  function addTask() {
    if (!task.trim()) return;
    setTasks([...tasks, { id: Date.now(), name: task, done: false }]);
    setTask("");
  }

  return (
    <div className="app" dir="rtl">
      <aside className="sidebar">
        <div className="logo">+A</div>
        <div className="tagline">YOUR GOALS. YOUR CAMP.</div>

        {["الرئيسية", "المهام", "التركيز", "الكامبات", "الإحصائيات"].map(item => (
          <button
            key={item}
            className={`nav-item ${page === item ? "active" : ""}`}
            onClick={() => setPage(item)}
          >
            {item}
          </button>
        ))}
      </aside>

      <main className="content">
        <header className="welcome">
          <h1>أهلاً بك في +A 👋</h1>
          <p className="muted">كل يوم فرصة جديدة لإنجاز أهدافك.</p>
        </header>

        {page === "الرئيسية" && (
          <>
            <div className="cards">
              <div className="card">
                <p className="muted">إجمالي المهام</p>
                <h2>{tasks.length}</h2>
              </div>
              <div className="card">
                <p className="muted">المهام المكتملة</p>
                <h2>{completed}</h2>
              </div>
              <div className="card">
                <p className="muted">نقاط XP</p>
                <h2>{completed * 10}</h2>
              </div>
            </div>
            <div className="section">
              <h2>ابدأ رحلتك</h2>
              <p className="muted">نظّم وقتك، أنجز أهدافك، وارتقِ بمستواك.</p>
              <button className="primary" onClick={() => setPage("المهام")}>
                أضف أول مهمة
              </button>
            </div>
          </>
        )}

        {page === "المهام" && (
          <div className="section">
            <h2>مهامي اليومية</h2>
            <input
              value={task}
              onChange={e => setTask(e.target.value)}
              placeholder="اكتب مهمة جديدة..."
            />
            <button className="primary" onClick={addTask}>إضافة المهمة</button>

            {tasks.map(t => (
              <div key={t.id} style={{ padding: "14px 0", borderBottom: "1px solid #282e40" }}>
                <label>
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={() => setTasks(tasks.map(x =>
                      x.id === t.id ? { ...x, done: !x.done } : x
                    ))}
                    style={{ width: "auto", marginLeft: 10 }}
                  />
                  <span style={{ textDecoration: t.done ? "line-through" : "none" }}>
                    {t.name}
                  </span>
                </label>
                <button
                  onClick={() => setTasks(tasks.filter(x => x.id !== t.id))}
                  style={{ float: "left", background: "transparent", color: "#f87171", border: 0 }}
                >
                  حذف
                </button>
              </div>
            ))}
          </div>
        )}

        {page === "التركيز" && (
          <div className="section">
            <h2>مساحة التركيز</h2>
            <p className="muted">استعد لجلسة إنجاز جديدة.</p>
            <h1>25:00</h1>
            <p className="muted">سيتم إضافة المؤقت الفعلي في المرحلة التالية.</p>
          </div>
        )}

        {page === "الكامبات" && (
          <div className="section">
            <h2>كامباتي</h2>
            <input value={camp} onChange={e => setCamp(e.target.value)} placeholder="اسم الكامب الجديد..." />
            <button className="primary" onClick={() => {
              if (camp.trim()) {
                alert("تم إنشاء الكامب: " + camp);
                setCamp("");
              }
            }}>
              إنشاء كامب
            </button>
          </div>
        )}

        {page === "الإحصائيات" && (
          <div className="section">
            <h2>إحصائياتي</h2>
            <p>المهام: {tasks.length}</p>
            <p>المكتملة: {completed}</p>
            <p>نسبة الإنجاز: {tasks.length ? Math.round(completed / tasks.length * 100) : 0}%</p>
            <p>XP: {completed * 10}</p>
          </div>
        )}
      </main>
    </div>
  );
}

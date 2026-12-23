"use client";

import { useState, useEffect } from "react";

export default function Home() {
  const [page, setPage] = useState("الرئيسية");

  // المهام
  const [tasks, setTasks] = useState([]);
  const [task, setTask] = useState("");

  // الكامبات
  const [camps, setCamps] = useState([]);
  const [campName, setCampName] = useState("");
  const [campDays, setCampDays] = useState(7);
  const [campGoals, setCampGoals] = useState("");
  const [goalInputs, setGoalInputs] = useState({});

  // التايمر
  const [timerMinutes, setTimerMinutes] = useState(25);
  const [customMinutes, setCustomMinutes] = useState(30);
  const [seconds, setSeconds] = useState(1500);
  const [running, setRunning] = useState(false);
  const [focusSeconds, setFocusSeconds] = useState(0);

  const completed = tasks.filter(t => t.done).length;
  const xp = completed * 10;

  // تشغيل المؤقت
  useEffect(() => {
    if (!running) return;

    const timer = setInterval(() => {
      setSeconds(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setRunning(false);
          setTimeout(() => alert("أحسنت! انتهت جلسة التركيز 🎉"), 100);
          return 0;
        }
        return prev - 1;
      });

      setFocusSeconds(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [running]);

  function addTask() {
    if (!task.trim()) return;

    setTasks(prev => [
      ...prev,
      { id: Date.now(), name: task, done: false }
    ]);

    setTask("");
  }

  function addCamp() {
    if (!campName.trim() || campDays < 1) return;

    const goals = campGoals
      .split("\n")
      .map(g => g.trim())
      .filter(Boolean)
      .map((g, i) => ({
        id: Date.now() + i,
        name: g,
        done: false
      }));

    setCamps(prev => [
      ...prev,
      {
        id: Date.now(),
        name: campName,
        days: Number(campDays),
        createdAt: Date.now(),
        goals
      }
    ]);

    setCampName("");
    setCampDays(7);
    setCampGoals("");

    alert("تم إنشاء الكامب بنجاح 🏕️");
  }

  function addGoal(campId) {
    const name = goalInputs[campId]?.trim();
    if (!name) return;

    setCamps(prev => prev.map(c =>
      c.id === campId
        ? {
            ...c,
            goals: [
              ...c.goals,
              { id: Date.now(), name, done: false }
            ]
          }
        : c
    ));

    setGoalInputs(prev => ({ ...prev, [campId]: "" }));
  }

  function toggleGoal(campId, goalId) {
    setCamps(prev => prev.map(c =>
      c.id === campId
        ? {
            ...c,
            goals: c.goals.map(g =>
              g.id === goalId ? { ...g, done: !g.done } : g
            )
          }
        : c
    ));
  }

  function formatTime() {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function chooseTime(minutes) {
    setRunning(false);
    setTimerMinutes(minutes);
    setSeconds(minutes * 60);
  }

  function applyCustomTime() {
    const value = Number(customMinutes);

    if (!Number.isInteger(value) || value < 1 || value > 240) {
      alert("اختار مدة من دقيقة إلى 240 دقيقة");
      return;
    }

    chooseTime(value);
  }

  function resetTimer() {
    setRunning(false);
    setSeconds(timerMinutes * 60);
  }

  const totalFocusMinutes = Math.floor(focusSeconds / 60);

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

        {/* الرئيسية */}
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
                <h2>{xp}</h2>
              </div>
            </div>

            <div className="section">
              <h2>ابدأ رحلتك</h2>
              <p className="muted">
                نظّم وقتك وأنجز أهدافك وارتقِ بمستواك.
              </p>
              <button className="primary" onClick={() => setPage("المهام")}>
                أضف مهمة
              </button>
            </div>
          </>
        )}

        {/* المهام */}
        {page === "المهام" && (
          <div className="section">
            <h2>مهامي اليومية</h2>

            <input
              value={task}
              onChange={e => setTask(e.target.value)}
              placeholder="اكتب مهمة جديدة..."
            />

            <button className="primary" onClick={addTask}>
              إضافة المهمة
            </button>

            {tasks.map(t => (
              <div key={t.id} className="card" style={{ marginTop: 12 }}>
                <label>
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={() => setTasks(prev =>
                      prev.map(x =>
                        x.id === t.id ? { ...x, done: !x.done } : x
                      )
                    )}
                    style={{ width: "auto", marginLeft: 10 }}
                  />

                  <span style={{
                    textDecoration: t.done ? "line-through" : "none"
                  }}>
                    {t.name}
                  </span>
                </label>

                <button onClick={() =>
                  setTasks(prev => prev.filter(x => x.id !== t.id))
                }>
                  حذف
                </button>
              </div>
            ))}
          </div>
        )}

        {/* التركيز */}
        {page === "التركيز" && (
          <div className="section">
            <h2>مساحة التركيز ⏱️</h2>

            <h1 style={{ fontSize: 65, textAlign: "center" }}>
              {formatTime()}
            </h1>

            <p className="muted" style={{ textAlign: "center" }}>
              اختر مدة جلسة التركيز
            </p>

            <div className="cards">
              {[25, 45, 60, 90].map(n => (
                <button
                  key={n}
                  className={timerMinutes === n ? "primary" : "card"}
                  onClick={() => chooseTime(n)}
                  disabled={running}
                >
                  {n} دقيقة
                </button>
              ))}
            </div>

            <div style={{ marginTop: 20 }}>
              <input
                type="number"
                min="1"
                max="240"
                value={customMinutes}
                onChange={e => setCustomMinutes(e.target.value)}
                placeholder="مدة مخصصة بالدقائق"
                disabled={running}
              />

              <button
                className="primary"
                onClick={applyCustomTime}
                disabled={running}
              >
                تطبيق المدة
              </button>
            </div>

            <div style={{ marginTop: 20 }}>
              <button
                className="primary"
                onClick={() => setRunning(true)}
                disabled={running || seconds === 0}
              >
                تشغيل
              </button>

              <button
                onClick={() => setRunning(false)}
                disabled={!running}
                style={{ marginRight: 10 }}
              >
                إيقاف مؤقت
              </button>

              <button onClick={resetTimer} style={{ marginRight: 10 }}>
                إعادة ضبط
              </button>
            </div>

            <div className="card" style={{ marginTop: 20 }}>
              <p>إجمالي وقت التركيز</p>
              <h2>{totalFocusMinutes} دقيقة</h2>
            </div>
          </div>
        )}

        {/* الكامبات */}
        {page === "الكامبات" && (
          <div className="section">
            <h2>🏕️ كامباتي</h2>

            <p className="muted">
              أنشئ كامب وحدد أهدافك وتابع تقدمك.
            </p>

            <input
              value={campName}
              onChange={e => setCampName(e.target.value)}
              placeholder="اسم الكامب..."
            />

            <p>مدة الكامب بالأيام</p>

            <input
              type="number"
              min="1"
              max="365"
              value={campDays}
              onChange={e => setCampDays(e.target.value)}
            />

            <p>أهداف الكامب (كل هدف في سطر)</p>

            <textarea
              value={campGoals}
              onChange={e => setCampGoals(e.target.value)}
              placeholder={"إنهاء المهام\nمراجعة الدروس\nتحقيق أهدافي"}
              rows={5}
              style={{
                width: "100%",
                padding: 12,
                borderRadius: 10,
                marginBottom: 12
              }}
            />

            <button className="primary" onClick={addCamp}>
              إنشاء الكامب
            </button>

            {camps.map(c => {
              const done = c.goals.filter(g => g.done).length;
              const total = c.goals.length;
              const progress = total
                ? Math.round(done / total * 100)
                : 0;

              const endDate = c.createdAt + c.days * 86400000;
              const remaining = Math.max(
                0,
                Math.ceil((endDate - Date.now()) / 86400000)
              );

              return (
                <div className="card" key={c.id} style={{ marginTop: 20 }}>
                  <h2>{c.name}</h2>

                  <p className="muted">
                    مدة الكامب: {c.days} يوم
                  </p>

                  <p className="muted">
                    الأيام المتبقية: {remaining}
                  </p>

                  <h3>التقدم: {progress}%</h3>

                  <div style={{
                    height: 10,
                    background: "#282e40",
                    borderRadius: 20,
                    overflow: "hidden"
                  }}>
                    <div style={{
                      width: `${progress}%`,
                      height: "100%",
                      background: "#22c55e"
                    }} />
                  </div>

                  <h3 style={{ marginTop: 20 }}>أهداف الكامب</h3>

                  {c.goals.map(g => (
                    <div key={g.id} style={{ padding: 8 }}>
                      <label>
                        <input
                          type="checkbox"
                          checked={g.done}
                          onChange={() => toggleGoal(c.id, g.id)}
                          style={{ width: "auto", marginLeft: 10 }}
                        />

                        <span style={{
                          textDecoration: g.done ? "line-through" : "none"
                        }}>
                          {g.name}
                        </span>
                      </label>
                    </div>
                  ))}

                  <input
                    value={goalInputs[c.id] || ""}
                    onChange={e => setGoalInputs(prev => ({
                      ...prev,
                      [c.id]: e.target.value
                    }))}
                    placeholder="أضف هدفًا جديدًا..."
                  />

                  <button
                    className="primary"
                    onClick={() => addGoal(c.id)}
                  >
                    إضافة هدف
                  </button>

                  <button
                    onClick={() => {
                      if (confirm("هل تريد حذف هذا الكامب؟")) {
                        setCamps(prev => prev.filter(x => x.id !== c.id));
                      }
                    }}
                    style={{ marginRight: 10 }}
                  >
                    حذف الكامب
                  </button>
                </div>
              );
            })}

            {camps.length === 0 && (
              <p className="muted" style={{ marginTop: 20 }}>
                لم تنشئ أي كامب بعد.
              </p>
            )}
          </div>
        )}

        {/* الإحصائيات */}
        {page === "الإحصائيات" && (
          <div className="section">
            <h2>إحصائياتي 📊</h2>

            <p>إجمالي المهام: {tasks.length}</p>
            <p>المهام المكتملة: {completed}</p>

            <p>
              نسبة الإنجاز:
              {" "}
              {tasks.length
                ? Math.round(completed / tasks.length * 100)
                : 0}%
            </p>

            <p>XP: {xp}</p>
            <p>عدد الكامبات: {camps.length}</p>
            <p>الأهداف المكتملة داخل الكامبات: {
              camps.reduce(
                (sum, c) => sum + c.goals.filter(g => g.done).length,
                0
              )
            }</p>

            <p>وقت التركيز: {totalFocusMinutes} دقيقة</p>
          </div>
        )}

      </main>
    </div>
  );
}

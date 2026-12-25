async function addTask() {
  if (!task.trim()) {
    setMessage("اكتب اسم المهمة أولًا");
    return;
  }

  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: user.id,
      title: task.trim(),
      completed: false
    })
    .select()
    .single();

  if (error) {
    setMessage("خطأ إضافة المهمة: " + error.message);
    return;
  }

  setTasks(old => [
    ...old,
    { id: data.id, name: data.title, done: data.completed }
  ]);

  setTask("");
  setMessage("تمت إضافة المهمة بنجاح");
}

async function addCamp() {
  if (!campName.trim()) {
    setMessage("اكتب اسم الكامب أولًا");
    return;
  }

  if (!Number.isInteger(Number(campDays)) || Number(campDays) < 1) {
    setMessage("اكتب مدة كامب صحيحة");
    return;
  }

  const { data: camp, error } = await supabase
    .from("camps")
    .insert({
      user_id: user.id,
      name: campName.trim(),
      duration: Number(campDays),
      start_date: new Date().toISOString().slice(0, 10)
    })
    .select()
    .single();

  if (error) {
    setMessage("خطأ إنشاء الكامب: " + error.message);
    return;
  }

  const goalNames = campGoals
    .split("\n")
    .map(value => value.trim())
    .filter(Boolean);

  let savedGoals = [];

  if (goalNames.length > 0) {
    const { data, error: goalError } = await supabase
      .from("camp_goals")
      .insert(goalNames.map(title => ({
        user_id: user.id,
        camp_id: camp.id,
        title,
        completed: false
      })))
      .select();

    if (goalError) {
      setMessage("الكامب اتحفظ لكن الأهداف لم تحفظ: " + goalError.message);
    } else {
      savedGoals = data.map(g => ({
        id: g.id,
        name: g.title,
        done: g.completed
      }));
    }
  }

  setCamps(old => [{
    id: camp.id,
    name: camp.name,
    days: camp.duration,
    startDate: camp.start_date,
    goals: savedGoals
  }, ...old]);

  setCampName("");
  setCampDays("7");
  setCampGoals("");

  if (goalNames.length === 0 || savedGoals.length > 0) {
    setMessage("تم إنشاء الكامب بنجاح");
  }
}


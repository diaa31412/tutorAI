const scheduleModel = require('../models/scheduleModel');
const userModel = require('../models/userModel');

async function createSchedule(req, res) {
  try {
    const { subject_id, target_date } = req.body;
    const schedule = await scheduleModel.createSchedule({
      user_id: req.userId,
      subject_id,
      target_date,
    });
    return res.status(201).json(schedule);
  } catch (err) {
    return res.status(500).json({ error: 'تعذر إنشاء الجدول', details: err.message });
  }
}

async function listSchedules(req, res) {
  const schedules = await scheduleModel.getActiveSchedules(req.userId);
  return res.json(schedules);
}

async function cancelSchedule(req, res) {
  await scheduleModel.deactivateSchedule(req.params.id);
  return res.json({ message: 'تم إلغاء الجدول' });
}

// ---------- subscriptions ----------
async function createSubscription(req, res) {
  try {
    const { plan_type, start_date, end_date } = req.body;
    const subscription = await userModel.createSubscription({
      user_id: req.userId,
      plan_type,
      start_date,
      end_date,
    });
    return res.status(201).json(subscription);
  } catch (err) {
    return res.status(500).json({ error: 'تعذر إنشاء الاشتراك', details: err.message });
  }
}

async function getSubscriptionStatus(req, res) {
  const subscription = await userModel.getActiveSubscription(req.userId);
  return res.json({ active: !!subscription, subscription });
}

module.exports = {
  createSchedule,
  listSchedules,
  cancelSchedule,
  createSubscription,
  getSubscriptionStatus,
};

const router = require("express").Router();
const Subscriber = require("../models/Subscriber");
const Message = require("../models/Message");
const { rateLimit } = require("../middleware/rateLimit");

const isEmail = (e) => typeof e === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
const clean = (s, max = 500) => String(s ?? "").replace(/[<>]/g, "").trim().slice(0, max);

router.post("/newsletter", rateLimit("newsletter", 10, 60 * 60e3), async (req, res, next) => {
  try {
    const { email } = req.body || {};
    if (!isEmail(email)) return res.status(400).json({ error: "Please enter a valid email." });
    const e = email.trim().toLowerCase();
    if (await Subscriber.exists({ email: e })) return res.json({ message: "You're already subscribed!" });
    await Subscriber.create({ email: e });
    res.status(201).json({ message: "Welcome to ZN STORE! Check your inbox for 10% off." });
  } catch (e) { next(e); }
});

router.post("/contact", rateLimit("contact", 5, 60 * 60e3, "You've sent several messages. Please wait a while before sending another."), async (req, res, next) => {
  try {
    const { name, email, message } = req.body || {};
    if (!clean(name) || !isEmail(email) || clean(message).length < 5)
      return res.status(400).json({ error: "Please fill all fields correctly (message min 5 characters)." });
    await Message.create({ name: clean(name, 100), email: email.trim(), message: clean(message, 2000) });
    res.status(201).json({ message: "Thanks! We'll reply within 24 hours." });
  } catch (e) { next(e); }
});

module.exports = router;

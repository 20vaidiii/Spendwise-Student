const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD,
  },
});

const sendWelcomeEmail = async (name, email) => {
  try {
    await transporter.sendMail({
      from: `"SpendWise Student" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Welcome to SpendWise Student! 🎉",

      html: `
        <div style="font-family: Arial, sans-serif; background:#f4f8ff; padding:30px;">
          <div style="max-width:600px; margin:auto; background:white; border-radius:16px; overflow:hidden;">

            <div style="background:#7AACEB; padding:30px; text-align:center; color:white;">
              <h1>SpendWise Student</h1>
              <p>Smart Student Expense Management</p>
            </div>

            <div style="padding:30px; color:#333;">
              <h2>Hello ${name}, 👋</h2>

              <p>
                Welcome to SpendWise Student! Your account has been
                successfully created.
              </p>

              <p>
                We're excited to help you track your expenses,
                understand your spending habits, and manage your savings.
              </p>

              <p>Thank you for joining us!</p>

              <h3 style="color:#7AACEB;">Happy Tracking! 💙</h3>
              <p>Team SpendWise Student</p>
            </div>

            <div style="background:#f1f5fb; padding:15px; text-align:center; color:#777;">
              <small>This is an automated welcome email. Please do not reply.</small>
            </div>

          </div>
        </div>
      `,
    });

    console.log(`Welcome email sent to ${email}`);
    return true;

  } catch (error) {
    console.error("Welcome email error:", error.message);
    return false;
  }
};

module.exports = sendWelcomeEmail;
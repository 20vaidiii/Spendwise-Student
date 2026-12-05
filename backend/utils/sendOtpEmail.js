const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD,
  },
});

const sendOtpEmail = async (email, otp) => {
  try {
    await transporter.sendMail({
      from: `"SpendWise Student" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Password Reset OTP - SpendWise Student",

      html: `
        <div style="font-family:Arial,sans-serif;background:#f4f8ff;padding:30px;">
          <div style="max-width:550px;margin:auto;background:white;border-radius:16px;overflow:hidden;">
            <div style="background:#7AACEB;padding:25px;text-align:center;color:white;">
              <h1>SpendWise Student</h1>
              <p>Password Reset Verification</p>
            </div>

            <div style="padding:30px;color:#333;text-align:center;">
              <h2>Your OTP</h2>
              <h1 style="letter-spacing:10px;color:#7AACEB;">
                ${otp}
              </h1>
              <p>This OTP is valid for 10 minutes.</p>
              <p>If you did not request a password reset, ignore this email.</p>
            </div>
          </div>
        </div>
      `,
    });

    console.log(`Password reset OTP sent to ${email}`);
    return true;
  } catch (error) {
    console.error("OTP email error:", error.message);
    return false;
  }
};

module.exports = sendOtpEmail;
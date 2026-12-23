<!doctype html>
<html>
<body style="margin:0;padding:24px;background:#f5f5f4;font-family:Arial,Helvetica,sans-serif;color:#1c1917">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px">
        <h1 style="margin:0 0 8px;font-size:20px">Confirm your email</h1>
        <p style="margin:0 0 24px;color:#57534e">Hi {{ $user->name }}, enter this code on NEXUS to confirm your email address.</p>
        <p style="margin:0 0 24px;font-size:32px;font-weight:bold;letter-spacing:8px">{{ $code }}</p>
        <p style="margin:0;color:#78716c;font-size:13px">The code works for 30 minutes. If you did not sign up for NEXUS, you can ignore this email.</p>
    </div>
</body>
</html>

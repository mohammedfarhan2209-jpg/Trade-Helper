// This page is served by the Worker itself. No dashboard files or third-party requests before login.
export function loginPage(message = '') {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><title>Sign in · Trade Helper</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0c1016;color:#edf3fa;font:15px/1.5 system-ui,sans-serif}
main{min-height:100svh;display:grid;place-items:center;padding:20px;background:radial-gradient(ellipse at top,#132629,transparent 60%)}
section{background:#111820;border:1px solid #2c3642;border-radius:20px;width:min(100%,398px);padding:clamp(22px,5vw,36px);box-shadow:0 16px 58px #0003}
header{display:flex;align-items:center;gap:10px;font-size:19px;font-weight:650;letter-spacing:-.5px}
svg{width:31px;color:#58e3b9}h1{font-size:26px;letter-spacing:-.7px;margin:30px 0 6px}
p,small{color:#a5b4c7}p{margin:0 0 24px}label{display:block;font-size:14px;font-weight:550}
input,button{font:inherit;width:100%;border-radius:9px;padding:12px 14px}
input{margin:7px 0 16px;background:#0c1016;color:white;border:1px solid #415365}
input:focus,button:focus-visible{outline:2px solid #58e3b9;outline-offset:3px}
button{background:#58e3b9;color:#092821;border:none;cursor:pointer;font-weight:700}button:hover{background:#81f4cd}
small{display:block;margin-top:22px} [role=alert]{color:#ff94a1;font-size:14px;margin-bottom:12px}
</style></head><body><main><section>
<header><svg aria-hidden="true" viewBox="0 0 32 32" fill="currentColor"><path d="M2 12l8-5v19l-8 5zm10-4 8-5v19l-8 5zm10-2 8-5v19l-8 5z"/></svg>Trade Helper</header>
<h1>Private dashboard</h1><p>Sign in to view your charts and market data.</p>
<form method="post" action="/auth/login">
<label for="password">Dashboard password</label>
<input id="password" type="password" autocomplete="current-password" name="password" required maxlength="128" autofocus>
${message ? '<p role="alert">' + message + '</p>' : ''}
<button type="submit">Sign in</button></form>
<small>Use a trusted device. Sessions last up to 8 hours. Drawings stay in this browser after sign-out.</small>
</section></main></body></html>`
}

async function login() {
    const username = document.getElementById("username").value.trim();

    const password = document.getElementById("password").value;

    const errorElement = document.getElementById("error-message");
    errorElement.textContent = "";

    try {
        const response = await fetch(
            "/auth/login",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username: username,
                    password: password
                })
            }
        );

        const data = await response.json();

        if (data.success) {
            showSuccessAndRedirect('/dashboard');
        } else {
            errorElement.textContent = data.error;
        }
    } catch (error) {
        console.error(error);

        errorElement.textContent = "Login failed";
    }
}

function showSuccessAndRedirect(redirectUrl) {
    const overlay = document.getElementById('success-overlay');
    const lottie = document.getElementById('success-lottie');

    overlay.classList.add('active');

    // Wait for animation to finish, then redirect
    lottie.addEventListener('complete', () => {
        window.location.href = redirectUrl;
    }, { once: true });

    // Fallback: redirect after 3s if 'complete' never fires
    setTimeout(() => {
        window.location.href = redirectUrl;
    }, 3000);
}

document.getElementById("username").addEventListener(
        "keydown",
        (event) => {

            if (event.key === "Enter") {

                event.preventDefault();

                document
                    .getElementById("password")
                    .focus();
            }
        }
    );

document.getElementById("login-form").addEventListener(
        "submit",
        (event) => {
            event.preventDefault();
            login();
        }
    );
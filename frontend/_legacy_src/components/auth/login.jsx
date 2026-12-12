import { loginUser } from "../../Api/auth";
import { useNavigate, Link } from "react-router-dom";
import { useEffect } from "react";

const backend_url = import.meta.env.VITE_API_backend_URL;

const handleGoogleLogin = () => {
    window.location.href = `${backend_url}/auth/google/login/`;
};

function Login() {
    const navigate = useNavigate();

    // =========================
    // Google Login Callback
    // =========================
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);

        const access = params.get("access");
        const refresh = params.get("refresh");

        if (access && refresh) {
            console.log("google login successful");
            localStorage.setItem("accessToken", access);
            localStorage.setItem("refreshToken", refresh);

            // Remove tokens from URL and go homepage
            navigate("/", { replace: true });
        }
    }, [navigate]);

    // =========================
    // Normal Login
    // =========================
    async function handleSubmit(e) {
        e.preventDefault();

        const isloginsuccessfull = await loginUser({
            phone: e.target.phone.value,
            password: e.target.password.value,
        });

        console.log(isloginsuccessfull);

        if (isloginsuccessfull.success) {
            navigate("/");
        }
    }

    return (
        <div className="min-h-[calc(100vh-78px)] bg-gradient-to-br from-slate-100 via-white to-indigo-100 flex items-center justify-center px-4 py-4">

            {/* ================= MAIN CONTAINER ================= */}
            <div className="w-full max-w-[410px]">

                {/* ================= LOGO ================= */}
                <div className="flex flex-col items-center mb-4">

                    <Link
                        to="/"
                        className="flex items-center justify-center group"
                    >

                        <img
                            src="/Manor.png"
                            alt="Manor Logo"
                            className="
                                w-[68px]
                                h-[48px]
                                object-contain
                                transition-transform
                                duration-300
                                group-hover:scale-105
                            "
                        />

                        <span
                            className="
                                ml-1
                                text-[26px]
                                font-serif
                                font-extrabold
                                tracking-[0.15em]
                                text-[#07164a]
                                group-hover:text-amber-500
                                transition-colors
                                duration-300
                            "
                        >
                            MANOR
                        </span>

                    </Link>
                </div>

                {/* ================= LOGIN CARD ================= */}
                <div
                    className="
                        w-full
                        bg-white
                        rounded-2xl
                        shadow-xl
                        border
                        border-slate-100
                        px-6
                        py-6
                        sm:px-7
                        sm:py-7
                    "
                >

                    {/* ================= HEADING ================= */}
                    <div className="text-center mb-5">

                        <h2 className="text-[24px] font-bold text-slate-900">
                            Welcome Back
                        </h2>

                    </div>

                    {/* ================= FORM ================= */}
                    <form onSubmit={handleSubmit}>

                        {/* PHONE */}
                        <div className="mb-4">

                            <label
                                htmlFor="phone"
                                className="block mb-1.5 text-xs font-semibold text-slate-700"
                            >
                                Phone Number
                            </label>

                            <div className="relative">

                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">

                                    <svg
                                        className="w-4.5 h-4.5"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth="1.8"
                                            d="M3 5.5A2.5 2.5 0 015.5 3H7a2 2 0 012 1.5l.7 2.1a2 2 0 01-.5 2L8 10a16 16 0 006 6l1.4-1.2a2 2 0 012-.5l2.1.7A2 2 0 0121 17v1.5a2.5 2.5 0 01-2.5 2.5C10.49 21 3 13.51 3 5.5z"
                                        />
                                    </svg>

                                </span>

                                <input
                                    id="phone"
                                    name="phone"
                                    type="text"
                                    placeholder="Enter your phone number"
                                    required
                                    className="
                                        w-full
                                        h-10
                                        bg-slate-50
                                        border
                                        border-slate-200
                                        rounded-lg
                                        pl-10
                                        pr-4
                                        text-sm
                                        text-slate-800
                                        placeholder:text-slate-400
                                        outline-none
                                        transition-all
                                        duration-200
                                        focus:bg-white
                                        focus:border-indigo-500
                                        focus:ring-4
                                        focus:ring-indigo-500/10
                                    "
                                />

                            </div>

                        </div>

                        {/* PASSWORD */}
                        <div className="mb-5">

                            <label
                                htmlFor="password"
                                className="block mb-1.5 text-xs font-semibold text-slate-700"
                            >
                                Password
                            </label>

                            <div className="relative">

                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">

                                    <svg
                                        className="w-4.5 h-4.5"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth="1.8"
                                            d="M7 10V7a5 5 0 0110 0v3M5 10h14v10H5V10z"
                                        />
                                    </svg>

                                </span>

                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    placeholder="Enter your password"
                                    required
                                    className="
                                        w-full
                                        h-10
                                        bg-slate-50
                                        border
                                        border-slate-200
                                        rounded-lg
                                        pl-10
                                        pr-4
                                        text-sm
                                        text-slate-800
                                        placeholder:text-slate-400
                                        outline-none
                                        transition-all
                                        duration-200
                                        focus:bg-white
                                        focus:border-indigo-500
                                        focus:ring-4
                                        focus:ring-indigo-500/10
                                    "
                                />

                            </div>

                        </div>

                        {/* ================= LOGIN BUTTON ================= */}
                        <button
                            type="submit"
                            className="
                                w-full
                                h-10
                                rounded-lg
                                bg-[#07164a]
                                text-white
                                text-sm
                                font-semibold
                                tracking-wide
                                shadow-md
                                shadow-[#07164a]/20
                                hover:bg-indigo-700
                                hover:-translate-y-[1px]
                                active:translate-y-0
                                transition-all
                                duration-300
                            "
                        >
                            Login
                        </button>

                    </form>

                    {/* ================= DIVIDER ================= */}
                    <div className="flex items-center gap-3 my-4">

                        <div className="flex-1 h-px bg-slate-200" />

                        <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                            or
                        </span>

                        <div className="flex-1 h-px bg-slate-200" />

                    </div>

                    {/* ================= GOOGLE BUTTON ================= */}
                    <button
                        type="button"
                        onClick={handleGoogleLogin}
                        className="
                            w-full
                            flex
                            items-center
                            justify-center
                            gap-3
                            border
                            border-gray-300
                            rounded-lg
                            py-3
                            hover:bg-gray-50
                            transition
                        "
                    >

                        <svg
                            className="w-5 h-5"
                            viewBox="0 0 24 24"
                        >
                            <path
                                fill="#4285F4"
                                d="M21.35 12.23c0-.79-.07-1.55-.2-2.27H12v4.3h5.23a4.47 4.47 0 0 1-1.94 2.94v2.45h3.14c1.84-1.7 2.92-4.2 2.92-7.42z"
                            />
                            <path
                                fill="#34A853"
                                d="M12 21.5c2.63 0 4.84-.87 6.45-2.35l-3.14-2.45c-.87.58-1.98.93-3.31.93-2.55 0-4.71-1.72-5.49-4.03H3.27v2.53A9.75 9.75 0 0 0 12 21.5z"
                            />
                            <path
                                fill="#FBBC05"
                                d="M6.51 13.6A5.86 5.86 0 0 1 6.2 12c0-.56.1-1.1.31-1.6V7.87H3.27A9.74 9.74 0 0 0 2.25 12c0 1.57.38 3.05 1.02 4.13l3.24-2.53z"
                            />
                            <path
                                fill="#EA4335"
                                d="M12 6.37c1.43 0 2.71.49 3.72 1.45l2.79-2.79C16.84 3.41 14.63 2.5 12 2.5a9.75 9.75 0 0 0-8.73 5.37l3.24 2.53C7.29 8.09 9.45 6.37 12 6.37z"
                            />
                        </svg>

                        Continue with Google

                    </button>

                    {/* ================= REGISTER ================= */}
                    <div className="text-center mt-5">

                        <p className="text-xs text-slate-500">
                            Don't have an account?
                        </p>

                        <Link
                            to="/register"
                            className="
                                flex
                                items-center
                                justify-center
                                w-full
                                h-10
                                mt-2
                                rounded-lg
                                border-2
                                border-[#07164a]
                                text-[#07164a]
                                text-sm
                                font-semibold
                                hover:bg-[#07164a]
                                hover:text-white
                                hover:-translate-y-[1px]
                                active:translate-y-0
                                transition-all
                                duration-300
                            "
                        >
                            Create an Account
                        </Link>

                    </div>

                </div>

                {/* ================= FOOTER ================= */}
                <p className="text-center text-[10px] text-slate-400 mt-3">
                    © 2026 Manor. All rights reserved.
                </p>

            </div>

        </div>
    );
}

export default Login;
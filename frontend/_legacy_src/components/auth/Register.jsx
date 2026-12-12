import { registerUser } from "../../Api/auth.js";
import { useNavigate, Link } from "react-router-dom";

function Register() {
    const navigate = useNavigate();

    async function handleSubmit(e) {
        e.preventDefault();

        const data = {
            username: e.target.username.value,
            password: e.target.password.value,
            phone: e.target.phone.value,
            email: e.target.email.value,
            first_name: e.target.first_name.value,
            last_name: e.target.last_name.value,
        };

        console.log("Sending register data:", data);

        const result = await registerUser(data);

        if (result.success) {
            navigate("/login");
        } else {
            console.error("Registration failed:", result.error);

            alert(
                typeof result.error === "object"
                    ? JSON.stringify(result.error, null, 2)
                    : result.error
            );
        }
    }

    return (
        <div className="min-h-[calc(100vh-78px)] bg-gradient-to-br from-slate-100 via-white to-indigo-100 flex items-center justify-center px-4 py-2">

            <div className="w-full max-w-[500px]">

                {/* ================= REGISTER CARD ================= */}
                <div
                    className="
                        w-full
                        bg-white
                        rounded-2xl
                        shadow-[0_12px_40px_rgba(15,23,42,0.10)]
                        border
                        border-slate-200/70
                        px-7
                        py-5
                        sm:px-8
                        sm:py-6
                    "
                >

                    {/* ================= HEADING ================= */}
                    <div className="text-center mb-5">

                        <h1 className="text-[28px] font-extrabold tracking-tight text-[#07164a]">
                            Create Account
                        </h1>

                        <div className="mx-auto mt-2 h-1 w-12 rounded-full bg-indigo-600" />

                    </div>


                    {/* ================= FORM ================= */}
                    <form
                        onSubmit={handleSubmit}
                        className="space-y-3"
                    >

                        {/* Username */}
                        <input
                            id="username"
                            name="username"
                            type="text"
                            placeholder="Username"
                            required
                            className="
                                w-full
                                h-11
                                bg-slate-50
                                border
                                border-slate-200
                                rounded-xl
                                px-4
                                text-[14px]
                                font-medium
                                text-slate-800
                                placeholder:text-slate-500
                                outline-none
                                transition-all
                                duration-200
                                focus:bg-white
                                focus:border-indigo-500
                                focus:ring-4
                                focus:ring-indigo-500/10
                            "
                        />


                        {/* First Name + Last Name */}
                        <div className="grid grid-cols-2 gap-3">

                            <input
                                id="first_name"
                                name="first_name"
                                type="text"
                                placeholder="First Name"
                                required
                                className="
                                    w-full
                                    h-11
                                    bg-slate-50
                                    border
                                    border-slate-200
                                    rounded-xl
                                    px-4
                                    text-[14px]
                                    font-medium
                                    text-slate-800
                                    placeholder:text-slate-500
                                    outline-none
                                    transition-all
                                    duration-200
                                    focus:bg-white
                                    focus:border-indigo-500
                                    focus:ring-4
                                    focus:ring-indigo-500/10
                                "
                            />

                            <input
                                id="last_name"
                                name="last_name"
                                type="text"
                                placeholder="Last Name"
                                required
                                className="
                                    w-full
                                    h-11
                                    bg-slate-50
                                    border
                                    border-slate-200
                                    rounded-xl
                                    px-4
                                    text-[14px]
                                    font-medium
                                    text-slate-800
                                    placeholder:text-slate-500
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


                        {/* Email */}
                        <input
                            id="email"
                            name="email"
                            type="email"
                            placeholder="Email Address"
                            required
                            className="
                                w-full
                                h-11
                                bg-slate-50
                                border
                                border-slate-200
                                rounded-xl
                                px-4
                                text-[14px]
                                font-medium
                                text-slate-800
                                placeholder:text-slate-500
                                outline-none
                                transition-all
                                duration-200
                                focus:bg-white
                                focus:border-indigo-500
                                focus:ring-4
                                focus:ring-indigo-500/10
                            "
                        />


                        {/* Phone */}
                        <input
                            id="phone"
                            name="phone"
                            type="text"
                            placeholder="Phone Number"
                            required
                            className="
                                w-full
                                h-11
                                bg-slate-50
                                border
                                border-slate-200
                                rounded-xl
                                px-4
                                text-[14px]
                                font-medium
                                text-slate-800
                                placeholder:text-slate-500
                                outline-none
                                transition-all
                                duration-200
                                focus:bg-white
                                focus:border-indigo-500
                                focus:ring-4
                                focus:ring-indigo-500/10
                            "
                        />


                        {/* Password */}
                        <input
                            id="password"
                            name="password"
                            type="password"
                            placeholder="Password"
                            required
                            minLength={6}
                            className="
                                w-full
                                h-11
                                bg-slate-50
                                border
                                border-slate-200
                                rounded-xl
                                px-4
                                text-[14px]
                                font-medium
                                text-slate-800
                                placeholder:text-slate-500
                                outline-none
                                transition-all
                                duration-200
                                focus:bg-white
                                focus:border-indigo-500
                                focus:ring-4
                                focus:ring-indigo-500/10
                            "
                        />


                        {/* ================= CREATE ACCOUNT ================= */}
                        <button
                            type="submit"
                            className="
                                w-full
                                h-11
                                rounded-xl
                                bg-[#07164a]
                                text-white
                                text-[14px]
                                font-bold
                                tracking-wide
                                shadow-lg
                                shadow-[#07164a]/15
                                hover:bg-indigo-700
                                hover:-translate-y-[1px]
                                active:translate-y-0
                                transition-all
                                duration-300
                            "
                        >
                            Create Account
                        </button>

                    </form>


                    {/* ================= DIVIDER ================= */}
                    <div className="flex items-center gap-3 my-4">

                        <div className="flex-1 h-px bg-slate-200" />

                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">
                            OR
                        </span>

                        <div className="flex-1 h-px bg-slate-200" />

                    </div>


                    {/* ================= GOOGLE BUTTON ================= */}
                    <button
                        type="button"
                        className="
                            w-full
                            h-11
                            rounded-xl
                            border
                            border-slate-200
                            bg-white
                            text-slate-700
                            text-[14px]
                            font-bold
                            flex
                            items-center
                            justify-center
                            gap-2.5
                            hover:bg-slate-50
                            hover:border-slate-300
                            hover:-translate-y-[1px]
                            active:translate-y-0
                            transition-all
                            duration-300
                        "
                    >

                        <svg
                            className="w-5 h-5 shrink-0"
                            viewBox="0 0 24 24"
                        >
                            <path
                                fill="#4285F4"
                                d="M21.35 12.27c0-.78-.07-1.53-.2-2.27H12v4.3h5.24a4.48 4.48 0 01-1.94 2.94v2.45h3.14c1.84-1.69 2.91-4.18 2.91-7.42z"
                            />
                            <path
                                fill="#34A853"
                                d="M12 21.75c2.63 0 4.84-.87 6.45-2.36l-3.14-2.45c-.87.58-1.98.92-3.31.92-2.54 0-4.69-1.72-5.46-4.03H3.3v2.53A9.75 9.75 0 0012 21.75z"
                            />
                            <path
                                fill="#FBBC05"
                                d="M6.54 13.83A5.86 5.86 0 016.23 12c0-.64.11-1.27.31-1.83V7.64H3.3A9.75 9.75 0 002.25 12c0 1.57.38 3.06 1.05 4.36l3.24-2.53z"
                            />
                            <path
                                fill="#EA4335"
                                d="M12 6.14c1.43 0 2.71.49 3.72 1.45l2.79-2.79C16.84 3.12 14.63 2.25 12 2.25A9.75 9.75 0 003.3 7.64l3.24 2.53C7.31 7.86 9.46 6.14 12 6.14z"
                            />
                        </svg>

                        Continue with Google

                    </button>


                    {/* ================= LOGIN ================= */}
                    <div className="flex items-center justify-center gap-2 mt-4 text-sm">

                        <span className="text-slate-500">
                            Already have an account?
                        </span>

                        <Link
                            to="/login"
                            className="
                                text-[#07164a]
                                font-bold
                                hover:text-indigo-600
                                hover:underline
                                transition-colors
                                duration-200
                            "
                        >
                            Login
                        </Link>

                    </div>

                </div>

                {/* Footer */}
                <p className="text-center text-[10px] text-slate-400 mt-2">
                    © 2026 Manor. All rights reserved.
                </p>

            </div>

        </div>
    );
}

export default Register;
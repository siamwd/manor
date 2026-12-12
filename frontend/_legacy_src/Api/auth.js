import axios from 'axios';
const backend_url = import.meta.env.VITE_API_backend_URL;

export async function registerUser(data){
    console.log(data);
    try{
        const res = await axios.post(`${backend_url}/auth/register/`,data)
        console.log("user register successfully",res.data)
    }
    catch(error){
        console.error("error register user:",error);
        
    }
}
export async function loginUser(data) {
    try{
        const res = await axios.post(`${backend_url}/auth/login/`,data)
        console.log("Login Sucessfully",res.data)
        localStorage.setItem("accessToken",res.data.access);
        localStorage.setItem("refreshToken",res.data.refresh);
        return {success: true};

    }
    catch(error){
        console.log("error logging in user:", error)
        return {success: false};


    }
    
}
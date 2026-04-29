// app/api/auth/[...nextauth]/route.js
import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import connectToDatabase from "@/lib/mongodb";
import User from "@/models/User";
import bcrypt from "bcryptjs";

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      // Ye define karta hai ki backend kya expect kar raha hai
      credentials: {
        email: { label: "Email / SR Number", type: "text" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        await connectToDatabase();

        // 1. User dhoondho
        const user = await User.findOne({ email: credentials.email });
        if (!user) {
          throw new Error("Invalid Email or Password");
        }

        // 2. Password verify karo
        const isPasswordMatch = await bcrypt.compare(credentials.password, user.password);
        if (!isPasswordMatch) {
          throw new Error("Invalid Email or Password");
        }

        // 3. Agar sab sahi hai, toh ye data return karo (Ye JWT token mein jayega)
        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role, // Sabse important part!
        };
      }
    })
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    // Jab user login karta hai, token mein extra data daalo
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    // Token ka data frontend session mein bhejo taaki UI ko pata chale user kon hai
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.role = token.role;
      }
      return session;
    }
  },
  pages: {
    signIn: '/login', // Humara custom login page jo hum banayenge
  },
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
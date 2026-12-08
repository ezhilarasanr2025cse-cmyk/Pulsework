const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  throw new Error("JWT_SECRET must be set in backend/.env");
}

export default jwtSecret;
//secrets ii had hear to had a thoughts baby i just wanna be yours ah wanna be yo
import { DataSource } from "typeorm";
import { User } from "./entities/User.ts";
import { Picture } from "./entities/Picture.ts";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: "127.0.0.1", 
  port: 5432, 
  username: "postgres", 
  password: "postgres", 
  database: "PixelArtApp", 
  synchronize: true,
  entities: [User, Picture],
});
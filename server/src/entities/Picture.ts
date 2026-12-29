import {PrimaryGeneratedColumn, Column, Entity, ManyToOne, CreateDateColumn} from "typeorm";
import { User } from "./User.ts";

@Entity()
export class Picture {
    @PrimaryGeneratedColumn("uuid")
    picture_id: string;

    @Column({type: "varchar"})
    name: string;

    @Column({type: "jsonb"})
    picture_data: string[][];

    @ManyToOne(() => User)
    author: User;

    @CreateDateColumn()
    created_at: Date;

    @CreateDateColumn()
    updated_at: Date;
}
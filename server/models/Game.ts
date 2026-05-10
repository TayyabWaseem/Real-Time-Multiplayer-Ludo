// This is the database blueprints
// This file tells MongoDB what a "Game" looks like
// We need to make an interface

import mongoose, { Schema, model, Document } from 'mongoose';

// the typescript interface
interface IGame extends Document {
    total_players: number;
    players: []; // can make a seperate interface but this works too
    status: string;
    started_at: Date;
    finished_at: Date;
}

// the mongoose blueprint
const gameSchema = new Schema<IGame>({
    total_players: { type: Number, required: true },
    players: [{
        user_id: mongoose.Schema.Types.ObjectId,
        username: String,
        color: { type: String, enum: ['red', 'blue', 'green', 'yellow']},
        rank: Number,
        coins_earned: Number,
    }],
    status: { type: String, enum: ['waiting', 'playing', 'finished'], default: 'waiting'},
    started_at: Date,
    finished_at: Date,
});

export default model<IGame>('Game', gameSchema);
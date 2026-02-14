import React from "react";
import { motion } from "framer-motion";
import "./BroadcastScoreCard.css";

const BroadcastScoreCard = ({ match, innings, anim }) => {
    if (!match || !innings) return null;

    const team1Id = match.team1?._id?.toString();
    const team2Id = match.team2?._id?.toString();
    const battingTeamId = innings.battingTeam?.toString();
    const bowlingTeamId = innings.bowlingTeam?.toString();

    console.log("TOSS BATTING ID:", battingTeamId);
    console.log("UI BATTING:", battingTeamId === team1Id ? match.team1?.shortName : (battingTeamId === team2Id ? match.team2?.shortName : "Unknown"));

    const battingTeam =
        battingTeamId === team1Id
            ? match.team1
            : battingTeamId === team2Id
                ? match.team2
                : null;

    const bowlingTeam =
        bowlingTeamId === team1Id
            ? match.team1
            : bowlingTeamId === team2Id
                ? match.team2
                : null;

    const striker = innings.batting?.find(b => b.isOnStrike);
    const nonStriker = innings.batting?.find(b => b.isBatting && !b.isOnStrike);
    const bowler = innings.bowling?.find(b => b.isBowling);

    return (
        <motion.div
            className="broadcast-scorecard"
            initial={{ y: -30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.4 }}
        >
            {/* Bowling Team Logo */}
            <div className="team-logo">
                {bowlingTeam?.logo && <img src={bowlingTeam.logo} alt={bowlingTeam.shortName} />}
            </div>

            {/* Score */}
            <div className="score-info">
                <div className="score-top">
                    <span>{battingTeam?.shortName || "--"}</span>
                    <span>{innings.totalRuns}/{innings.totalWickets}</span>
                    <span className="overs">
                        {innings.totalOvers}.{innings.totalBalls % 6}
                    </span>
                </div>
                {match.target?.runs && (
                    <div className="target">TARGET {match.target.runs}</div>
                )}
            </div>

            {/* Batsmen */}
            <div className="batsmen">
                {striker && (
                    <div className={`bat active ${anim?.boundary ? "pulse" : ""}`}>
                        <span>{striker.player?.name} *</span>
                        <strong>{striker.runs} ({striker.balls})</strong>
                    </div>
                )}
                {nonStriker && (
                    <div className="bat">
                        <span>{nonStriker.player?.name}</span>
                        <strong>{nonStriker.runs} ({nonStriker.balls})</strong>
                    </div>
                )}
            </div>

            {/* Bowler */}
            {bowler && (
                <div className="bowler">
                    <div>{bowler.player?.name}</div>
                    <div>
                        {bowler.wickets}-{bowler.runs} ({bowler.overs}.{bowler.balls % 6})
                    </div>
                </div>
            )}

            {/* Tournament - Optional display if needed or available */}
            {match.tournament?.name && (
                <div className="tournament">
                    {match.tournament.name}
                </div>
            )}

            {/* Batting Team Logo */}
            <div className="team-logo">
                {battingTeam?.logo && <img src={battingTeam.logo} alt={battingTeam.shortName} />}
            </div>
        </motion.div>
    );
};

export default BroadcastScoreCard;

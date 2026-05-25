// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract QuestLog {
    struct Quest {
        string title;
        string description;
        uint256 xpReward;
        uint256 completions;
        bool active;
        uint256 createdAt;
    }

    Quest[] public quests;
    mapping(address => uint256) public xp;
    mapping(address => uint256) public level;
    mapping(address => uint256[]) public completedQuests;
    mapping(uint256 => mapping(address => bool)) public hasDone;
    address public owner;

    constructor() { owner = msg.sender; }

    function createQuest(string calldata title, string calldata description, uint256 xpReward) external returns (uint256) {
        require(msg.sender == owner, "Not owner");
        uint256 id = quests.length;
        quests.push(Quest(title, description, xpReward, 0, true, block.timestamp));
        return id;
    }

    function completeQuest(uint256 id) external {
        require(quests[id].active, "Quest inactive");
        require(!hasDone[id][msg.sender], "Already done");
        hasDone[id][msg.sender] = true;
        quests[id].completions++;
        completedQuests[msg.sender].push(id);
        xp[msg.sender] += quests[id].xpReward;
        level[msg.sender] = xp[msg.sender] / 100;
    }

    function getQuest(uint256 id) external view returns (Quest memory) { return quests[id]; }
    function getMyQuests() external view returns (uint256[] memory) { return completedQuests[msg.sender]; }
    function totalQuests() external view returns (uint256) { return quests.length; }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title ZeroFormRegistry — Tamper-evident hash registry for published campus plans.
/// @notice Stores ONLY SHA-256 digests (bytes32) and timestamps. Zero student/staff PII is stored on-chain.
contract ZeroFormRegistry {
    mapping(bytes32 => uint256) public anchoredAt;
    mapping(bytes32 => address) public anchoredBy;
    mapping(bytes32 => string) public metadataTag; // e.g. "exam:v3"

    event PlanAnchored(bytes32 indexed docHash, address indexed by, string tag, uint256 timestamp);

    function anchor(bytes32 docHash, string calldata tag) external {
        require(anchoredAt[docHash] == 0, "Hash already anchored");
        anchoredAt[docHash] = block.timestamp;
        anchoredBy[docHash] = msg.sender;
        metadataTag[docHash] = tag;
        emit PlanAnchored(docHash, msg.sender, tag, block.timestamp);
    }

    function verify(bytes32 docHash) external view returns (bool exists, uint256 timestamp, address by, string memory tag) {
        uint256 ts = anchoredAt[docHash];
        return (ts != 0, ts, anchoredBy[docHash], metadataTag[docHash]);
    }
}

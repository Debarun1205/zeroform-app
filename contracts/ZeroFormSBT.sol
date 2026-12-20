// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title ZeroFormSBT — Minimal non-transferable Soulbound Badge registry for attendance & campus achievements.
/// @notice Badges are bound to the holder's wallet and cannot be transferred. Zero PII is stored on-chain.
contract ZeroFormSBT {
    address public immutable issuer;
    mapping(uint256 => address) public ownerOf;
    mapping(uint256 => bytes32) public proofHashOf;
    mapping(uint256 => string) public badgeTypeOf;
    uint256 public nextTokenId = 1;

    event BadgeIssued(uint256 indexed tokenId, address indexed recipient, string badgeType, bytes32 proofHash);

    modifier onlyIssuer() {
        require(msg.sender == issuer, "Only issuer");
        _;
    }

    constructor() {
        issuer = msg.sender;
    }

    function issue(address recipient, string calldata badgeType, bytes32 proofHash) external onlyIssuer returns (uint256 tokenId) {
        require(recipient != address(0), "Invalid recipient");
        tokenId = nextTokenId++;
        ownerOf[tokenId] = recipient;
        proofHashOf[tokenId] = proofHash;
        badgeTypeOf[tokenId] = badgeType;
        emit BadgeIssued(tokenId, recipient, badgeType, proofHash);
    }

    function transferFrom(address, address, uint256) external pure {
        revert("Soulbound: non-transferable");
    }
}

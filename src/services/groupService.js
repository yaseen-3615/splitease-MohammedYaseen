import { apiRequest } from './api';

export function fetchMyGroups({ page = 1, limit = 50 } = {}) {
  return apiRequest(`/groups?page=${page}&limit=${limit}`, {
    method: 'GET',
  });
}

export function createGroup({ name, maxMembers, secretAccessKey }) {
  return apiRequest('/groups', {
    method: 'POST',
    body: {
      name,
      ...(maxMembers !== undefined ? { maxMembers } : {}),
      ...(secretAccessKey ? { secretAccessKey } : {}),
    },
  });
}

export function updateGroup(groupId, payload) {
  return apiRequest(`/groups/${groupId}`, {
    method: 'PUT',
    body: payload,
  });
}

export function deleteGroup(groupId) {
  return apiRequest(`/groups/${groupId}`, {
    method: 'DELETE',
  });
}

export function fetchGroupDetails(groupId) {
  return apiRequest(`/groups/${groupId}`, {
    method: 'GET',
  });
}

export function joinGroupByInvite({ inviteCode, inviteToken, secretAccessKey }) {
  return apiRequest('/groups/join', {
    method: 'POST',
    body: {
      ...(inviteCode ? { inviteCode } : {}),
      ...(inviteToken ? { inviteToken } : {}),
      ...(secretAccessKey ? { secretAccessKey } : {}),
    },
  });
}

// Backward-compatible alias
export const joinGroupByCode = joinGroupByInvite;

export function resolveInviteLink(token) {
  return apiRequest(`/groups/invite-links/resolve/${encodeURIComponent(token)}`, {
    method: 'GET',
    auth: false,
  });
}

export function fetchMyJoinRequests() {
  return apiRequest('/groups/join-requests/mine', {
    method: 'GET',
  });
}

export function fetchJoinRequestStatus(requestId) {
  return apiRequest(`/groups/join-requests/${requestId}`, {
    method: 'GET',
  });
}

export function fetchGroupJoinRequests(groupId) {
  return apiRequest(`/groups/${groupId}/join-requests`, {
    method: 'GET',
  });
}

export function approveGroupJoinRequest(groupId, requestId) {
  return apiRequest(`/groups/${groupId}/join-requests/${requestId}/approve`, {
    method: 'POST',
  });
}

export function rejectGroupJoinRequest(groupId, requestId) {
  return apiRequest(`/groups/${groupId}/join-requests/${requestId}/reject`, {
    method: 'POST',
  });
}

export function transferGroupOwnership(groupId, newOwnerUserId) {
  return apiRequest(`/groups/${groupId}/transfer-ownership`, {
    method: 'POST',
    body: { newOwnerUserId },
  });
}

export function removeGroupMember(groupId, userId) {
  return apiRequest(`/groups/${groupId}/members/${userId}`, {
    method: 'DELETE',
  });
}

export function leaveGroup(groupId) {
  return apiRequest(`/groups/${groupId}/leave`, {
    method: 'POST',
  });
}

export function regenerateInviteCode(groupId) {
  return apiRequest(`/groups/${groupId}/invite-code/regenerate`, {
    method: 'POST',
  });
}

export function revokeInviteCode(groupId) {
  return apiRequest(`/groups/${groupId}/invite-code/revoke`, {
    method: 'POST',
  });
}

export function fetchInviteLinks(groupId) {
  return apiRequest(`/groups/${groupId}/invite-links`, {
    method: 'GET',
  });
}

export function createInviteLink(groupId, payload) {
  return apiRequest(`/groups/${groupId}/invite-links`, {
    method: 'POST',
    body: payload,
  });
}

export function revokeInviteLink(groupId, linkId) {
  return apiRequest(`/groups/${groupId}/invite-links/${linkId}/revoke`, {
    method: 'POST',
  });
}

export function regenerateInviteLink(groupId, linkId, payload = {}) {
  return apiRequest(`/groups/${groupId}/invite-links/${linkId}/regenerate`, {
    method: 'POST',
    body: payload,
  });
}

export function setGroupSecretKey(groupId, secretAccessKey) {
  return apiRequest(`/groups/${groupId}/secret-key`, {
    method: 'PUT',
    body: { secretAccessKey },
  });
}

export function regenerateGroupSecretKey(groupId) {
  return apiRequest(`/groups/${groupId}/secret-key/regenerate`, {
    method: 'POST',
  });
}

export function clearGroupSecretKey(groupId) {
  return apiRequest(`/groups/${groupId}/secret-key`, {
    method: 'DELETE',
  });
}

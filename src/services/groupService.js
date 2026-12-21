import { apiRequest } from './api';

export function fetchMyGroups({ page = 1, limit = 50 } = {}) {
  return apiRequest(`/groups?page=${page}&limit=${limit}`, {
    method: 'GET',
  });
}

export function createGroup({ name }) {
  return apiRequest('/groups', {
    method: 'POST',
    body: { name },
  });
}

export function updateGroup(groupId, { name }) {
  return apiRequest(`/groups/${groupId}`, {
    method: 'PUT',
    body: { name },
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

export function joinGroupByCode({ inviteCode }) {
  return apiRequest('/groups/join', {
    method: 'POST',
    body: { inviteCode },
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

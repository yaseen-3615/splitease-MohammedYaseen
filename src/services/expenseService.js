import { apiRequest } from './api';

export function fetchGroupExpenses(groupId, { page = 1, limit = 20 } = {}) {
  return apiRequest(`/groups/${groupId}/expenses?page=${page}&limit=${limit}`, {
    method: 'GET',
  });
}

export function fetchGroupExpenseById(groupId, expenseId) {
  return apiRequest(`/groups/${groupId}/expenses/${expenseId}`, {
    method: 'GET',
  });
}

export function createGroupExpense(
  groupId,
  { description, amount, paidBy, participants, date }
) {
  return apiRequest(`/groups/${groupId}/expenses`, {
    method: 'POST',
    body: {
      description,
      amount,
      paidBy,
      participants,
      ...(date ? { date } : {}),
    },
  });
}

export function updateGroupExpense(
  groupId,
  expenseId,
  { description, amount, paidBy, participants, date }
) {
  return apiRequest(`/groups/${groupId}/expenses/${expenseId}`, {
    method: 'PUT',
    body: {
      ...(description !== undefined ? { description } : {}),
      ...(amount !== undefined ? { amount } : {}),
      ...(paidBy !== undefined ? { paidBy } : {}),
      ...(participants !== undefined ? { participants } : {}),
      ...(date !== undefined ? { date } : {}),
    },
  });
}

export function deleteGroupExpense(groupId, expenseId) {
  return apiRequest(`/groups/${groupId}/expenses/${expenseId}`, {
    method: 'DELETE',
  });
}

export function fetchGroupSummary(groupId) {
  return apiRequest(`/groups/${groupId}/summary`, {
    method: 'GET',
  });
}

export function fetchGroupSettlements(groupId) {
  return apiRequest(`/groups/${groupId}/settlements`, {
    method: 'GET',
  });
}

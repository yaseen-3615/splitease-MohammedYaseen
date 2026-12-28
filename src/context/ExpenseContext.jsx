import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import {
  createGroupExpense,
  deleteGroupExpense,
  fetchGroupExpenses,
  fetchGroupSettlements,
  fetchGroupSummary,
  updateGroupExpense,
} from '../services/expenseService';
import {
  createGroup,
  deleteGroup,
  fetchGroupDetails,
  fetchMyGroups,
  joinGroupByInvite,
  leaveGroup,
  regenerateInviteCode,
  removeGroupMember,
  revokeInviteCode,
  transferGroupOwnership,
  updateGroup,
} from '../services/groupService';

export const ExpenseContext = createContext(null);

const EMPTY_PAGINATION = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 1,
};

export function ExpenseProvider({ children }) {
  const { isAuthenticated } = useAuth();

  const [groups, setGroups] = useState([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [groupsError, setGroupsError] = useState('');

  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [expensesPagination, setExpensesPagination] = useState(EMPTY_PAGINATION);
  const [summary, setSummary] = useState(null);
  const [settlements, setSettlements] = useState([]);
  const [totalSettledPaise, setTotalSettledPaise] = useState(0);
  const [recipientPayments, setRecipientPayments] = useState({});
  const [groupLoading, setGroupLoading] = useState(false);
  const [groupError, setGroupError] = useState('');

  const workspaceRequestIdRef = useRef(0);
  const selectedGroupIdRef = useRef(null);

  const clearGroupWorkspace = useCallback(() => {
    workspaceRequestIdRef.current += 1;
    selectedGroupIdRef.current = null;
    setSelectedGroupId(null);
    setSelectedGroup(null);
    setExpenses([]);
    setExpensesPagination(EMPTY_PAGINATION);
    setSummary(null);
    setSettlements([]);
    setTotalSettledPaise(0);
    setRecipientPayments({});
    setGroupError('');
    setGroupLoading(false);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setGroups([]);
      setGroupsError('');
      setGroupsLoading(false);
      clearGroupWorkspace();
    }
  }, [isAuthenticated, clearGroupWorkspace]);

  const loadGroups = useCallback(async () => {
    if (!isAuthenticated) return [];
    setGroupsLoading(true);
    setGroupsError('');
    try {
      const res = await fetchMyGroups();
      const list = Array.isArray(res.groups) ? res.groups : [];
      setGroups(list);
      return list;
    } catch (err) {
      setGroupsError(err.message || 'Failed to load your groups.');
      return [];
    } finally {
      setGroupsLoading(false);
    }
  }, [isAuthenticated]);

  const loadGroupWorkspace = useCallback(
    async (groupId, { page = 1 } = {}) => {
      if (!isAuthenticated || !groupId) return null;

      const requestId = ++workspaceRequestIdRef.current;
      const isSwitching = selectedGroupIdRef.current !== groupId;

      if (isSwitching) {
        selectedGroupIdRef.current = groupId;
        setSelectedGroupId(groupId);
        setSelectedGroup(null);
        setExpenses([]);
        setExpensesPagination(EMPTY_PAGINATION);
        setSummary(null);
        setSettlements([]);
        setTotalSettledPaise(0);
        setRecipientPayments({});
      }

      setGroupLoading(true);
      setGroupError('');

      try {
        const [groupRes, expRes, sumRes, setRes] = await Promise.all([
          fetchGroupDetails(groupId),
          fetchGroupExpenses(groupId, { page, limit: 20 }),
          fetchGroupSummary(groupId),
          fetchGroupSettlements(groupId),
        ]);

        // Discard stale responses if user switched groups or logged out
        if (workspaceRequestIdRef.current !== requestId) {
          return null;
        }

        setSelectedGroup(groupRes.group || null);
        setExpenses(Array.isArray(expRes.expenses) ? expRes.expenses : []);
        setExpensesPagination(expRes.pagination || EMPTY_PAGINATION);
        setSummary(sumRes.summary || null);
        setSettlements(Array.isArray(setRes.settlements) ? setRes.settlements : []);
        setTotalSettledPaise(Number(setRes.totalSettledPaise) || 0);
        setRecipientPayments(
          setRes.recipientPayments && typeof setRes.recipientPayments === 'object'
            ? setRes.recipientPayments
            : {}
        );
        return groupRes.group || null;
      } catch (err) {
        if (workspaceRequestIdRef.current !== requestId) {
          return null;
        }
        setGroupError(err.message || 'Failed to load group workspace.');
        if (err.status === 404 || err.status === 400) {
          setSelectedGroup(null);
          setExpenses([]);
          setSummary(null);
          setSettlements([]);
        }
        return null;
      } finally {
        if (workspaceRequestIdRef.current === requestId) {
          setGroupLoading(false);
        }
      }
    },
    [isAuthenticated]
  );

  const createNewGroup = useCallback(
    async (nameOrPayload) => {
      const payload =
        typeof nameOrPayload === 'string' ? { name: nameOrPayload } : nameOrPayload;
      const res = await createGroup(payload);
      await loadGroups();
      return res.group;
    },
    [loadGroups]
  );

  const joinGroup = useCallback(
    async (payload) => {
      const normalized =
        typeof payload === 'string' ? { inviteCode: payload } : payload;
      return joinGroupByInvite(normalized);
    },
    []
  );

  const editGroup = useCallback(
    async (groupId, nameOrPayload) => {
      const payload =
        typeof nameOrPayload === 'string' ? { name: nameOrPayload } : nameOrPayload;
      const res = await updateGroup(groupId, payload);
      setGroups((prev) => prev.map((g) => (g.id === groupId ? res.group : g)));
      setSelectedGroup((prev) =>
        prev && prev.id === groupId ? res.group : prev
      );
      return res.group;
    },
    []
  );

  const removeGroup = useCallback(
    async (groupId) => {
      const res = await deleteGroup(groupId);
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
      if (selectedGroupIdRef.current === groupId) {
        clearGroupWorkspace();
      }
      return res;
    },
    [clearGroupWorkspace]
  );

  const removeMember = useCallback(
    async (groupId, userId) => {
      const res = await removeGroupMember(groupId, userId);
      await loadGroupWorkspace(groupId, { page: expensesPagination.page });
      return res;
    },
    [loadGroupWorkspace, expensesPagination.page]
  );

  const leaveCurrentGroup = useCallback(
    async (groupId) => {
      const res = await leaveGroup(groupId);
      clearGroupWorkspace();
      await loadGroups();
      return res;
    },
    [clearGroupWorkspace, loadGroups]
  );

  const regenerateCode = useCallback(async (groupId) => {
    const res = await regenerateInviteCode(groupId);
    setSelectedGroup((prev) =>
      prev && prev.id === groupId
        ? {
            ...prev,
            inviteCode: res.inviteCode,
            inviteCodeStatus: res.inviteCodeStatus || 'active',
            inviteCodeUpdatedAt: res.inviteCodeUpdatedAt || prev.inviteCodeUpdatedAt,
          }
        : prev
    );
    return res.inviteCode;
  }, []);

  const revokeCode = useCallback(async (groupId) => {
    const res = await revokeInviteCode(groupId);
    setSelectedGroup((prev) =>
      prev && prev.id === groupId
        ? {
            ...prev,
            inviteCode: undefined,
            inviteCodeStatus: 'revoked',
            inviteCodeUpdatedAt: res.inviteCodeUpdatedAt || prev.inviteCodeUpdatedAt,
          }
        : prev
    );
    return res;
  }, []);

  const transferOwnership = useCallback(
    async (groupId, newOwnerUserId) => {
      const res = await transferGroupOwnership(groupId, newOwnerUserId);
      setGroups((prev) => prev.map((g) => (g.id === groupId ? res.group : g)));
      setSelectedGroup((prev) =>
        prev && prev.id === groupId ? res.group : prev
      );
      await loadGroupWorkspace(groupId, { page: expensesPagination.page });
      return res.group;
    },
    [loadGroupWorkspace, expensesPagination.page]
  );

  const addExpense = useCallback(
    async (groupId, payload) => {
      const res = await createGroupExpense(groupId, payload);
      await loadGroupWorkspace(groupId, { page: 1 });
      return res.expense;
    },
    [loadGroupWorkspace]
  );

  const editExpense = useCallback(
    async (groupId, expenseId, payload) => {
      const res = await updateGroupExpense(groupId, expenseId, payload);
      await loadGroupWorkspace(groupId, { page: expensesPagination.page });
      return res.expense;
    },
    [loadGroupWorkspace, expensesPagination.page]
  );

  const removeExpense = useCallback(
    async (groupId, expenseId) => {
      const res = await deleteGroupExpense(groupId, expenseId);
      await loadGroupWorkspace(groupId, { page: expensesPagination.page });
      return res;
    },
    [loadGroupWorkspace, expensesPagination.page]
  );

  const activeMembers = useMemo(() => {
    if (!selectedGroup?.members) return [];
    return selectedGroup.members
      .filter((m) => m.status === 'active')
      .map((m, idx) => ({
        id: String(m.user?.id || m.user),
        name: m.user?.name || 'Member',
        email: m.user?.email || '',
        role: m.role,
        status: m.status,
        colorIndex: idx,
      }));
  }, [selectedGroup]);

  const memberMap = useMemo(() => {
    const map = new Map();
    for (const member of activeMembers) {
      map.set(member.id, member);
    }
    return map;
  }, [activeMembers]);

  const value = useMemo(
    () => ({
      groups,
      groupsLoading,
      groupsError,
      loadGroups,
      createNewGroup,
      editGroup,
      removeGroup,
      joinGroup,
      selectedGroup,
      selectedGroupId,
      activeMembers,
      memberMap,
      expenses,
      expensesPagination,
      summary,
      settlements,
      totalSettledPaise,
      recipientPayments,
      groupLoading,
      groupError,
      loadGroupWorkspace,
      clearGroupWorkspace,
      removeMember,
      leaveCurrentGroup,
      regenerateCode,
      revokeCode,
      transferOwnership,
      addExpense,
      editExpense,
      removeExpense,
    }),
    [
      groups,
      groupsLoading,
      groupsError,
      loadGroups,
      createNewGroup,
      editGroup,
      removeGroup,
      joinGroup,
      selectedGroup,
      selectedGroupId,
      activeMembers,
      memberMap,
      expenses,
      expensesPagination,
      summary,
      settlements,
      totalSettledPaise,
      recipientPayments,
      groupLoading,
      groupError,
      loadGroupWorkspace,
      clearGroupWorkspace,
      removeMember,
      leaveCurrentGroup,
      regenerateCode,
      revokeCode,
      transferOwnership,
      addExpense,
      editExpense,
      removeExpense,
    ]
  );

  return <ExpenseContext.Provider value={value}>{children}</ExpenseContext.Provider>;
}

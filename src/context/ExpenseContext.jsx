import { createContext, useCallback, useEffect, useMemo, useReducer } from 'react';
import {
  calculateExpenseSummary,
  calculateSettlements,
  generateId,
} from '../utils/calculations';

export const ExpenseContext = createContext(null);

const STORAGE_KEY = 'spliteasy_groups_v1';

const emptyState = {
  groups: [], // [{ id, name, members: [{ id, name, username?, phone?, userId?, colorIndex }], createdAt }]
  activeGroupId: null,
  isCreatingGroup: false,
  expensesByGroup: {}, // { [groupId]: [{ id, description, amountPaise, paidBy, participants, createdAt }] }
};

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState;
    const parsed = JSON.parse(raw);
    const groups = Array.isArray(parsed.groups) ? parsed.groups : [];
    const expensesByGroup =
      parsed.expensesByGroup && typeof parsed.expensesByGroup === 'object'
        ? parsed.expensesByGroup
        : {};
    const activeGroupId =
      groups.some((g) => g.id === parsed.activeGroupId)
        ? parsed.activeGroupId
        : groups[0]?.id || null;

    return {
      groups,
      activeGroupId,
      isCreatingGroup: groups.length === 0,
      expensesByGroup,
    };
  } catch {
    return emptyState;
  }
}

function generateInviteCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

const ACTION_TYPES = {
  CREATE_GROUP: 'CREATE_GROUP',
  JOIN_GROUP: 'JOIN_GROUP',
  SWITCH_GROUP: 'SWITCH_GROUP',
  START_NEW_GROUP: 'START_NEW_GROUP',
  CANCEL_NEW_GROUP: 'CANCEL_NEW_GROUP',
  DELETE_GROUP: 'DELETE_GROUP',
  ADD_EXPENSE: 'ADD_EXPENSE',
  DELETE_EXPENSE: 'DELETE_EXPENSE',
};

function expenseReducer(state, action) {
  switch (action.type) {
    case ACTION_TYPES.CREATE_GROUP: {
      const newGroup = action.payload;
      return {
        ...state,
        groups: [newGroup, ...state.groups],
        activeGroupId: newGroup.id,
        isCreatingGroup: false,
        expensesByGroup: {
          ...state.expensesByGroup,
          [newGroup.id]: [],
        },
      };
    }
    case ACTION_TYPES.JOIN_GROUP: {
      const { groupId, newMember } = action.payload;
      return {
        ...state,
        groups: state.groups.map((g) =>
          g.id === groupId && newMember
            ? { ...g, members: [...g.members, newMember] }
            : g
        ),
        activeGroupId: groupId,
        isCreatingGroup: false,
      };
    }
    case ACTION_TYPES.SWITCH_GROUP:
      return {
        ...state,
        activeGroupId: action.payload,
        isCreatingGroup: false,
      };
    case ACTION_TYPES.START_NEW_GROUP:
      return {
        ...state,
        isCreatingGroup: true,
      };
    case ACTION_TYPES.CANCEL_NEW_GROUP:
      return {
        ...state,
        isCreatingGroup: state.groups.length === 0,
      };
    case ACTION_TYPES.DELETE_GROUP: {
      const targetId = action.payload;
      const remainingGroups = state.groups.filter((g) => g.id !== targetId);
      const nextExpensesByGroup = { ...state.expensesByGroup };
      delete nextExpensesByGroup[targetId];

      const nextActiveId =
        state.activeGroupId === targetId
          ? remainingGroups[0]?.id || null
          : state.activeGroupId;

      return {
        ...state,
        groups: remainingGroups,
        activeGroupId: nextActiveId,
        isCreatingGroup: remainingGroups.length === 0,
        expensesByGroup: nextExpensesByGroup,
      };
    }
    case ACTION_TYPES.ADD_EXPENSE: {
      if (!state.activeGroupId) return state;
      const currentList = state.expensesByGroup[state.activeGroupId] || [];
      return {
        ...state,
        expensesByGroup: {
          ...state.expensesByGroup,
          [state.activeGroupId]: [action.payload, ...currentList],
        },
      };
    }
    case ACTION_TYPES.DELETE_EXPENSE: {
      if (!state.activeGroupId) return state;
      const currentList = state.expensesByGroup[state.activeGroupId] || [];
      return {
        ...state,
        expensesByGroup: {
          ...state.expensesByGroup,
          [state.activeGroupId]: currentList.filter((exp) => exp.id !== action.payload),
        },
      };
    }
    default:
      return state;
  }
}

/**
 * Provides persistent multi-group & expense state structured for backend migration.
 */
export function ExpenseProvider({ children }) {
  const [state, dispatch] = useReducer(expenseReducer, undefined, loadPersistedState);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          groups: state.groups,
          activeGroupId: state.activeGroupId,
          expensesByGroup: state.expensesByGroup,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [state.groups, state.activeGroupId, state.expensesByGroup]);

  const activeGroup = useMemo(() => {
    if (state.isCreatingGroup || !state.activeGroupId) return null;
    return state.groups.find((g) => g.id === state.activeGroupId) || null;
  }, [state.groups, state.activeGroupId, state.isCreatingGroup]);

  const expenses = useMemo(() => {
    if (!activeGroup) return [];
    return state.expensesByGroup[activeGroup.id] || [];
  }, [activeGroup, state.expensesByGroup]);

  const createGroup = useCallback(({ name, memberNames, members: richMembers }) => {
    const trimmedName = String(name || '').trim() || 'Daily Expenses';
    const sourceList = Array.isArray(richMembers)
      ? richMembers
      : (memberNames || []).map((n) => ({ name: n }));

    const members = sourceList.map((item, index) => ({
      id: generateId(),
      name: String(item.name || '').trim(),
      username: item.username || '',
      phone: item.phone || '',
      userId: item.userId || null,
      colorIndex: index,
    }));

    dispatch({
      type: ACTION_TYPES.CREATE_GROUP,
      payload: {
        id: generateId(),
        name: trimmedName,
        inviteCode: generateInviteCode(),
        members,
        createdAt: new Date().toISOString(),
      },
    });
  }, []);

  const joinGroupByCode = useCallback(
    ({ inviteCode, memberName, username = '', phone = '' }) => {
      const normalizedCode = String(inviteCode || '').trim().toUpperCase();
      if (!normalizedCode) {
        throw new Error('Please enter a group invite code.');
      }

      const targetGroup = state.groups.find(
        (g) => (g.inviteCode || '').toUpperCase() === normalizedCode
      );
      if (!targetGroup) {
        throw new Error('No group found with that invite code.');
      }

      const trimmedMember = String(memberName || '').trim();
      let newMember = null;

      if (trimmedMember) {
        const alreadyInGroup = targetGroup.members.some(
          (m) => m.name.toLowerCase() === trimmedMember.toLowerCase()
        );
        if (!alreadyInGroup) {
          newMember = {
            id: generateId(),
            name: trimmedMember,
            username,
            phone,
            userId: null,
            colorIndex: targetGroup.members.length,
          };
        }
      }

      dispatch({
        type: ACTION_TYPES.JOIN_GROUP,
        payload: { groupId: targetGroup.id, newMember },
      });
      return targetGroup;
    },
    [state.groups]
  );

  const switchGroup = useCallback((groupId) => {
    dispatch({ type: ACTION_TYPES.SWITCH_GROUP, payload: groupId });
  }, []);

  const startNewGroup = useCallback(() => {
    dispatch({ type: ACTION_TYPES.START_NEW_GROUP });
  }, []);

  const cancelNewGroup = useCallback(() => {
    dispatch({ type: ACTION_TYPES.CANCEL_NEW_GROUP });
  }, []);

  const deleteGroup = useCallback((groupId) => {
    dispatch({ type: ACTION_TYPES.DELETE_GROUP, payload: groupId });
  }, []);

  const addExpense = useCallback(
    ({ description, amountPaise, paidBy, participants }) => {
      if (!activeGroup) return;
      const memberIds = activeGroup.members.map((m) => m.id);
      const selectedParticipants =
        Array.isArray(participants) && participants.length > 0
          ? participants
          : memberIds;

      dispatch({
        type: ACTION_TYPES.ADD_EXPENSE,
        payload: {
          id: generateId(),
          description: description.trim(),
          amountPaise,
          paidBy,
          participants: selectedParticipants,
          createdAt: new Date().toISOString(),
        },
      });
    },
    [activeGroup]
  );

  const deleteExpense = useCallback((expenseId) => {
    dispatch({
      type: ACTION_TYPES.DELETE_EXPENSE,
      payload: expenseId,
    });
  }, []);

  const memberMap = useMemo(() => {
    const map = new Map();
    if (activeGroup?.members) {
      for (const member of activeGroup.members) {
        map.set(member.id, member);
      }
    }
    return map;
  }, [activeGroup]);

  const summary = useMemo(
    () => calculateExpenseSummary(activeGroup?.members || [], expenses),
    [activeGroup, expenses]
  );

  const settlements = useMemo(
    () => calculateSettlements(summary.memberSummaries),
    [summary.memberSummaries]
  );

  const value = useMemo(
    () => ({
      groups: state.groups,
      group: activeGroup,
      activeGroupId: state.activeGroupId,
      isCreatingGroup: state.isCreatingGroup,
      expenses,
      memberMap,
      summary,
      settlements,
      createGroup,
      joinGroupByCode,
      switchGroup,
      startNewGroup,
      cancelNewGroup,
      deleteGroup,
      addExpense,
      deleteExpense,
    }),
    [
      state.groups,
      activeGroup,
      state.activeGroupId,
      state.isCreatingGroup,
      expenses,
      memberMap,
      summary,
      settlements,
      createGroup,
      joinGroupByCode,
      switchGroup,
      startNewGroup,
      cancelNewGroup,
      deleteGroup,
      addExpense,
      deleteExpense,
    ]
  );

  return <ExpenseContext.Provider value={value}>{children}</ExpenseContext.Provider>;
}

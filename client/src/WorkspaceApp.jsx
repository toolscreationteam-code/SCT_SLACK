import React, { useEffect, useRef, useState } from 'react';
import io from 'socket.io-client';
import confetti from 'canvas-confetti';
import { motion } from 'motion/react';
import { Users } from 'lucide-react';
import LoginScreen from './components/LoginScreen';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import CreateChannelModal from './components/CreateChannelModal';
import EditChannelModal from './components/EditChannelModal';
import ChannelMembersModal from './components/ChannelMembersModal';
import NotificationsModal from './components/NotificationsModal';
import UserManagementModal from './components/UserManagementModal';
import WorkspaceRail from './components/WorkspaceRail';
import WorkspaceSettingsModal from './components/WorkspaceSettingsModal';
import { isSoundMuted, setSoundMuted, playNotificationSound } from './utils/sound';

const endpoint = (path) => path;

function getStoredUser() {
  try {
    const expires = localStorage.getItem('sct_slack_session_expires');
    if (expires && Date.now() > Number(expires)) {
      localStorage.removeItem('sct_slack_current_user');
      localStorage.removeItem('sct_slack_session_expires');
      localStorage.removeItem('sct_active_workspace');
      return null;
    }
    const localRaw = localStorage.getItem('sct_slack_current_user');
    if (localRaw) return JSON.parse(localRaw);
    const sessionRaw = sessionStorage.getItem('sct_slack_current_user');
    if (sessionRaw) return JSON.parse(sessionRaw);
    return null;
  } catch {
    return null;
  }
}

function WorkspacePicker({ workspaces, user, onChoose }) {
  return (
    <div className="min-h-screen bg-[#1a1d21] text-white grid place-items-center p-5">
      <div className="w-full max-w-3xl">
        <div className="text-center mb-8">
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl grid place-items-center bg-[#4a154b] border border-amber-400/40">
            <Users className="text-amber-300" />
          </div>
          <h1 className="text-2xl font-black">Choose a workspace</h1>
          <p className="text-sm text-gray-400 mt-2">
            {user.name}, select where you want to start today.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          {workspaces.map((ws, i) => (
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              key={ws.id}
              onClick={() => onChoose(ws)}
              className="group text-left rounded-2xl p-5 bg-[#222529] border border-[#383c40] hover:border-amber-400/70 hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-start gap-3">
                <span className="w-12 h-12 rounded-xl bg-[#4a154b] grid place-items-center text-amber-200 font-black">
                  {ws.icon || ws.name.slice(0, 3)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-bold truncate">{ws.name}</span>
                  <span className="block text-xs text-gray-400 mt-1">
                    {ws.member_count || 0} members · {ws.my_role?.replace('_', ' ') || 'member'}
                  </span>
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-4 line-clamp-2">
                {ws.description || 'A dedicated AVK workspace.'}
              </p>
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
}

function WorkspaceLoading() {
  return (
    <div className="min-h-screen bg-[#1a1d21] text-white grid place-items-center p-6">
      <div className="text-center">
        <div className="mx-auto h-12 w-12 rounded-2xl border-4 border-[#4a154b] border-t-[#ECB22E] animate-spin" />
        <h1 className="mt-5 text-lg font-bold">Loading your workspace…</h1>
        <p className="mt-2 text-sm text-gray-400">Preparing your channels and member directory.</p>
      </div>
    </div>
  );
}

export default function WorkspaceApp() {
  const [currentUser, setCurrentUser] = useState(getStoredUser);
  const [users, setUsers] = useState([]);
  const [directoryUsers, setDirectoryUsers] = useState([]);
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [channels, setChannels] = useState([]);
  const [activeChannel, setActiveChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [members, setMembers] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [workspaceUnread, setWorkspaceUnread] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [typingByChannel, setTypingByChannel] = useState({});
  const [soundMuted, setSoundMutedState] = useState(isSoundMuted);

  const [picker, setPicker] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(Boolean(currentUser));
  const [mobile, setMobile] = useState(false);
  const [createChannel, setCreateChannel] = useState(false);
  const [editChannel, setEditChannel] = useState(false);
  const [memberModal, setMemberModal] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userManagement, setUserManagement] = useState(false);
  const [workspaceSettings, setWorkspaceSettings] = useState(false);

  const socketRef = useRef(null);
  const activeRef = useRef(null);
  const workspaceRef = useRef(null);
  const channelsRef = useRef([]);
  const workspacesRef = useRef([]);
  const currentUserRef = useRef(currentUser);
  const seenMessageIdsRef = useRef(new Set());
  const typingTimeoutsRef = useRef({});
  const lastTypingEmitRef = useRef(0);

  useEffect(() => {
    activeRef.current = activeChannel;
  }, [activeChannel]);

  useEffect(() => {
    workspaceRef.current = activeWorkspace;
  }, [activeWorkspace]);

  useEffect(() => {
    channelsRef.current = channels;
  }, [channels]);

  useEffect(() => {
    workspacesRef.current = workspaces;
  }, [workspaces]);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  const safeUsers = Array.isArray(users) ? users : [];
  const isAdmin = currentUser?.role === 'super_admin' && currentUser?.username === '002';

  const json = async (url, opts) => {
    const r = await fetch(endpoint(url), opts);
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || 'Request failed');
    return data;
  };

  const toggleSound = () => {
    const next = !soundMuted;
    setSoundMuted(next);
    setSoundMutedState(next);
  };

  const loadUsers = async (workspaceId) => {
    try {
      const query = workspaceId ? `?workspaceId=${workspaceId}&userId=${currentUserRef.current?.id}` : '';
      const data = await json(`/api/users${query}`);
      setUsers(data);
      return data;
    } catch {
      setUsers([]);
      return [];
    }
  };

  const loadDirectoryUsers = async () => {
    try {
      setDirectoryUsers(await json('/api/users'));
    } catch {
      setDirectoryUsers([]);
    }
  };

  const loadWorkspaces = async (userId = currentUserRef.current?.id) => {
    if (!userId) return [];
    try {
      const data = await json(`/api/workspaces?userId=${userId}`);
      setWorkspaces(data);
      return data;
    } catch {
      return [];
    }
  };

  // Sign-in account picker uses complete directory when signed out.
  useEffect(() => {
    if (!currentUser) loadUsers();
  }, [currentUser]);

  const loadChannels = async (workspace = activeWorkspace, preferredChannelId = null) => {
    const user = currentUserRef.current;
    if (!user?.id || !workspace?.id) return [];
    try {
      const data = await json(`/api/channels?userId=${user.id}&workspaceId=${workspace.id}`);
      setChannels(data);
      const next =
        data.find((c) => Number(c.id) === Number(preferredChannelId)) ||
        data.find((c) => c.is_announcement) ||
        data[0] ||
        null;
      setActiveChannel(next);
      const counts = {};
      data.forEach((c) => {
        if (c.unread_count) counts[c.id] = c.unread_count;
      });
      setUnreadCounts(counts);
      return data;
    } catch {
      setChannels([]);
      setActiveChannel(null);
      return [];
    }
  };

  const selectWorkspace = async (ws, preferredChannelId = null) => {
    if (!ws) return;
    setWorkspaceLoading(true);
    setActiveWorkspace(ws);
    setWorkspaceUnread((prev) => {
      if (!prev[ws.id]) return prev;
      const copy = { ...prev };
      delete copy[ws.id];
      return copy;
    });
    localStorage.setItem('sct_active_workspace', String(ws.id));
    setPicker(false);
    setUsers([]);
    setChannels([]);
    setActiveChannel(null);
    setMessages([]);
    setMembers([]);
    await Promise.all([loadUsers(ws.id), loadChannels(ws, preferredChannelId)]);
    setWorkspaceLoading(false);
    if (currentUserRef.current?.id) {
      fetch(`/api/workspaces/${ws.id}/set-default`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUserRef.current.id })
      }).catch(() => {});
    }
  };

  const loadMessages = async (channelId) => {
    try {
      const data = await json(`/api/channels/${channelId}/messages?userId=${currentUserRef.current?.id}`);
      data.forEach((m) => seenMessageIdsRef.current.add(m.id));
      setMessages(data);
    } catch {
      setMessages([]);
    }
  };

  const loadMembers = async (channelId) => {
    try {
      setMembers(await json(`/api/channels/${channelId}/members?userId=${currentUserRef.current?.id}`));
    } catch {
      setMembers([]);
    }
  };

  const markRead = (channelId) => {
    const uid = currentUserRef.current?.id;
    if (!uid || !channelId) return;
    fetch(`/api/channels/${channelId}/read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: uid })
    }).catch(() => {});
  };

  useEffect(() => {
    if (!activeChannel?.id) return;
    markRead(activeChannel.id);
    setUnreadCounts((p) => {
      const n = { ...p };
      delete n[activeChannel.id];
      return n;
    });
    loadMessages(activeChannel.id);
    if (activeChannel.is_direct) {
      setMembers([]);
    } else {
      loadMembers(activeChannel.id);
    }
    socketRef.current?.emit('join_channel', activeChannel.id);
  }, [activeChannel?.id, activeChannel?.is_direct]);

  useEffect(() => {
    if (!currentUser?.id) return;
    let cancelled = false;
    const initialise = async () => {
      setWorkspaceLoading(true);
      if (currentUser.role === 'super_admin') loadDirectoryUsers();
      const list = await loadWorkspaces(currentUser.id);
      if (cancelled) return;
      const saved = Number(localStorage.getItem('sct_active_workspace'));
      const workspace =
        list.find((x) => x.id === saved) ||
        list.find((x) => Number(x.is_default) === 1) ||
        (list.length === 1 ? list[0] : null);
      if (workspace) {
        await selectWorkspace(workspace);
      } else {
        setPicker(true);
        setWorkspaceLoading(false);
      }
    };
    initialise();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  useEffect(() => {
    if (!currentUser?.id) return;
    json(`/api/notifications?userId=${currentUser.id}`)
      .then(setNotifications)
      .catch(() => {});

    const origin =
      window.location.hostname === 'localhost' && window.location.port === '5173'
        ? 'http://localhost:5000'
        : window.BACKEND_URL || '/';

    const socket = io(origin, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    const connected = () => {
      socket.emit('user_connected', currentUser.id);
      if (activeRef.current?.id) {
        socket.emit('join_channel', activeRef.current.id);
      }
    };

    socket.on('connect', connected);
    socket.on('online_users', (x) => setOnlineUsers((x || []).map(Number)));

    socket.on('new_message', (msg) => {
      const isAlreadySeen = seenMessageIdsRef.current.has(msg.id);
      seenMessageIdsRef.current.add(msg.id);

      const isMyMsg = Number(msg.user_id) === Number(currentUserRef.current?.id);
      const isActiveChat = Number(activeRef.current?.id) === Number(msg.channel_id);

      if (isActiveChat) {
        setMessages((p) => (p.some((x) => x.id === msg.id) ? p : [...p, msg]));
        if (!isMyMsg && !isAlreadySeen) {
          markRead(msg.channel_id);
          if (document.hidden) playNotificationSound();
        }
        return;
      }

      if (isAlreadySeen || isMyMsg) return;

      playNotificationSound();

      const msgWsId = Number(msg.workspace_id);
      const currentWsId = Number(workspaceRef.current?.id);

      if (!msgWsId || msgWsId === currentWsId) {
        setUnreadCounts((p) => ({
          ...p,
          [msg.channel_id]: (p[msg.channel_id] || 0) + 1
        }));
        const knownChannel = channelsRef.current.some((c) => Number(c.id) === Number(msg.channel_id));
        if (!knownChannel && workspaceRef.current) {
          json(`/api/channels?userId=${currentUserRef.current?.id}&workspaceId=${workspaceRef.current.id}`)
            .then((fresh) => {
              setChannels(fresh);
              socket.emit('join_channel', msg.channel_id);
            })
            .catch(() => {});
        }
      } else {
        setWorkspaceUnread((p) => ({
          ...p,
          [msgWsId]: (p[msgWsId] || 0) + 1
        }));
      }
    });

    socket.on('message_updated', (m) => {
      setMessages((p) => p.map((x) => (x.id === m.id ? { ...x, ...m } : x)));
    });

    socket.on('message_deleted', ({ messageId }) => {
      setMessages((p) => p.filter((x) => x.id !== messageId));
    });

    socket.on('message_reaction_updated', ({ messageId, reactions }) => {
      setMessages((p) => p.map((x) => (x.id === messageId ? { ...x, reactions } : x)));
    });

    socket.on('messages_read', ({ channelId, userId, userName, avatar, userRole, lastReadMessageId, readAt }) => {
      if (Number(activeRef.current?.id) !== Number(channelId)) return;
      setMessages((prev) =>
        prev.map((m) => {
          if (Number(m.id) > Number(lastReadMessageId) || Number(m.user_id) === Number(userId)) {
            return m;
          }
          const existingReadBy = Array.isArray(m.read_by) ? m.read_by : [];
          const alreadyHas = existingReadBy.some((r) => Number(r.user_id) === Number(userId));
          const nextReadBy = alreadyHas
            ? existingReadBy.map((r) =>
                Number(r.user_id) === Number(userId) ? { ...r, read_at: readAt || r.read_at } : r
              )
            : [...existingReadBy, { user_id: userId, user_name: userName, avatar, user_role: userRole, read_at: readAt }];
          const deliveredCount = Array.isArray(m.delivered_to) ? m.delivered_to.length : 0;
          return {
            ...m,
            read_by: nextReadBy,
            is_read: nextReadBy.length > 0,
            is_read_all: deliveredCount > 0 ? nextReadBy.length >= deliveredCount : m.is_read_all
          };
        })
      );
    });

    socket.on('channel_marked_read', ({ channelId }) => {
      setUnreadCounts((p) => {
        if (!p[channelId]) return p;
        const copy = { ...p };
        delete copy[channelId];
        return copy;
      });
    });

    socket.on('user_typing', ({ channelId, userName, isTyping }) => {
      if (!channelId || !userName) return;
      if (typingTimeoutsRef.current[channelId]) {
        clearTimeout(typingTimeoutsRef.current[channelId]);
      }
      if (!isTyping) {
        setTypingByChannel((p) => {
          const copy = { ...p };
          delete copy[channelId];
          return copy;
        });
        return;
      }
      setTypingByChannel((p) => ({ ...p, [channelId]: userName }));
      typingTimeoutsRef.current[channelId] = setTimeout(() => {
        setTypingByChannel((p) => {
          const copy = { ...p };
          delete copy[channelId];
          return copy;
        });
      }, 3000);
    });

    socket.on('notification', (n) => {
      setNotifications((p) => [n, ...p.filter((item) => item.id !== n.id)]);
      playNotificationSound();
    });

    socket.on('channel_created', (newChan) => {
      if (newChan?.id) socket.emit('join_channel', newChan.id);
      const currentWs = workspaceRef.current;
      if (currentWs && Number(newChan?.workspace_id) === Number(currentWs.id)) {
        json(`/api/channels?userId=${currentUserRef.current?.id}&workspaceId=${currentWs.id}`)
          .then(setChannels)
          .catch(() => {});
      }
    });

    socket.on('channel_updated', (updatedChan) => {
      setChannels((prev) =>
        prev.map((c) => (Number(c.id) === Number(updatedChan.id) ? { ...c, ...updatedChan } : c))
      );
      if (Number(activeRef.current?.id) === Number(updatedChan.id)) {
        setActiveChannel((prev) => (prev ? { ...prev, ...updatedChan } : prev));
      }
    });

    socket.on('channel_deleted', ({ channelId }) => {
      setChannels((prev) => prev.filter((c) => Number(c.id) !== Number(channelId)));
      if (Number(activeRef.current?.id) === Number(channelId)) {
        setActiveChannel(null);
      }
    });

    socket.on('member_updated', ({ channelId }) => {
      if (Number(activeRef.current?.id) === Number(channelId)) {
        loadMembers(channelId);
      }
      const currentWs = workspaceRef.current;
      if (currentWs) {
        json(`/api/channels?userId=${currentUserRef.current?.id}&workspaceId=${currentWs.id}`)
          .then(setChannels)
          .catch(() => {});
      }
    });

    socket.on('workspace_created', () => loadWorkspaces());
    socket.on('workspace_updated', () => loadWorkspaces());
    socket.on('workspace_deleted', ({ workspaceId }) => {
      loadWorkspaces().then((list) => {
        if (Number(workspaceRef.current?.id) === Number(workspaceId)) {
          if (list.length) selectWorkspace(list[0]);
          else setPicker(true);
        }
      });
    });

    socket.on('workspace_member_updated', ({ workspaceId }) => {
      loadWorkspaces();
      if (Number(workspaceRef.current?.id) === Number(workspaceId)) {
        loadUsers(workspaceId);
      }
    });

    socket.on('workspace_member_removed', ({ workspaceId, userId }) => {
      if (Number(userId) === Number(currentUserRef.current?.id)) {
        loadWorkspaces().then((list) => {
          if (Number(workspaceRef.current?.id) === Number(workspaceId)) {
            if (list.length) selectWorkspace(list[0]);
            else setPicker(true);
          }
        });
      } else if (Number(workspaceRef.current?.id) === Number(workspaceId)) {
        loadUsers(workspaceId);
      }
    });

    socket.on('user_updated', (updatedUser) => {
      if (updatedUser && Number(updatedUser.id) === Number(currentUserRef.current?.id)) {
        setCurrentUser((prev) => ({ ...prev, ...updatedUser }));
      }
      if (workspaceRef.current?.id) loadUsers(workspaceRef.current.id);
    });

    const timeoutsMap = typingTimeoutsRef.current;
    return () => {
      Object.values(timeoutsMap).forEach(clearTimeout);
      socket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const login = async (user, expiresAt, loginWorkspaces) => {
    if (expiresAt) {
      localStorage.setItem('sct_slack_current_user', JSON.stringify(user));
      localStorage.setItem('sct_slack_session_expires', String(expiresAt));
      sessionStorage.removeItem('sct_slack_current_user');
    } else {
      sessionStorage.setItem('sct_slack_current_user', JSON.stringify(user));
      localStorage.removeItem('sct_slack_current_user');
      localStorage.removeItem('sct_slack_session_expires');
    }
    setWorkspaceLoading(true);
    setPicker(false);
    setCurrentUser(user);
    const list = loginWorkspaces?.length ? loginWorkspaces : await loadWorkspaces(user.id);
    setWorkspaces(list);
    try {
      confetti({ particleCount: 45, spread: 55, origin: { y: 0.7 } });
    } catch {
      // Ignore confetti errors
    }
  };

  const logout = () => {
    localStorage.removeItem('sct_slack_current_user');
    localStorage.removeItem('sct_slack_session_expires');
    localStorage.removeItem('sct_active_workspace');
    sessionStorage.removeItem('sct_slack_current_user');
    seenMessageIdsRef.current.clear();
    setCurrentUser(null);
    setActiveWorkspace(null);
    setActiveChannel(null);
    setUsers([]);
    setChannels([]);
    setMessages([]);
    setNotifications([]);
    setUnreadCounts({});
    setWorkspaceUnread({});
    setWorkspaceLoading(false);
    socketRef.current?.disconnect();
  };

  const handleEmitTyping = (isTyping) => {
    if (!socketRef.current || !activeChannel?.id || !currentUser?.name) return;
    const now = Date.now();
    if (isTyping && now - lastTypingEmitRef.current < 1500) return;
    lastTypingEmitRef.current = now;
    socketRef.current.emit('typing', {
      channelId: activeChannel.id,
      userName: currentUser.name,
      isTyping
    });
  };

  const send = async (payload) => {
    if (!activeChannel?.id) return;
    try {
      handleEmitTyping(false);
      await json(`/api/channels/${activeChannel.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: currentUser.id, ...payload })
      });
    } catch (e) {
      alert(e.message);
    }
  };

  const deleteMessage = async (channelId, messageId) => {
    try {
      await json(`/api/channels/${channelId}/messages/${messageId}?requestedBy=${currentUser.id}`, {
        method: 'DELETE'
      });
    } catch (e) {
      alert(e.message);
    }
  };

  const editMessage = async (channelId, id, content) => {
    try {
      await json(`/api/channels/${channelId}/messages/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, requested_by: currentUser.id })
      });
    } catch (e) {
      alert(e.message);
    }
  };

  const react = async (messageId, emoji) => {
    await fetch(`/api/messages/${messageId}/reactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: currentUser.id, emoji })
    });
  };

  const create = async (data) => {
    const c = await json('/api/channels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, workspace_id: activeWorkspace.id })
    });
    setCreateChannel(false);
    await loadChannels(activeWorkspace, c.id);
  };

  const updateChannel = async (id, data) => {
    await json(`/api/channels/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requested_by: currentUser.id, ...data })
    });
    setEditChannel(false);
    loadChannels(activeWorkspace, id);
  };

  const deleteChannel = async (id) => {
    await json(`/api/channels/${id}?requestedBy=${currentUser.id}`, { method: 'DELETE' });
    setEditChannel(false);
    loadChannels(activeWorkspace);
  };

  const addMember = async (id) => {
    await fetch(`/api/channels/${activeChannel.id}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: id, requested_by: currentUser.id })
    });
    loadMembers(activeChannel.id);
  };

  const removeMember = async (id) => {
    await fetch(`/api/channels/${activeChannel.id}/members/${id}?requestedBy=${currentUser.id}`, {
      method: 'DELETE'
    });
    loadMembers(activeChannel.id);
  };

  const handleMarkAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    if (currentUser?.id) {
      fetch('/api/notifications/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      }).catch(() => {});
    }
  };

  const handleSelectNotification = async (n) => {
    setNotifications((p) => p.filter((x) => x.id !== n.id));
    setNotificationsOpen(false);
    fetch(`/api/notifications/${n.id}`, { method: 'DELETE' }).catch(() => {});

    if (n.workspace_id && Number(n.workspace_id) !== Number(activeWorkspace?.id)) {
      const targetWs = workspaces.find((w) => Number(w.id) === Number(n.workspace_id));
      if (targetWs) {
        await selectWorkspace(targetWs, n.channel_id);
        return;
      }
    }
    const targetChan = channels.find((x) => Number(x.id) === Number(n.channel_id));
    if (targetChan) setActiveChannel(targetChan);
  };

  const refreshed = async (created) => {
    const list = await loadWorkspaces();
    if (isAdmin) loadDirectoryUsers();
    if (created) {
      await selectWorkspace(created);
    } else if (activeWorkspace) {
      const match = list.find((x) => x.id === activeWorkspace.id);
      if (match) setActiveWorkspace(match);
    }
  };

  if (!currentUser) return <LoginScreen users={safeUsers} onLoginSuccess={login} />;
  if (workspaceLoading) return <WorkspaceLoading />;
  if (picker) return <WorkspacePicker user={currentUser} workspaces={workspaces} onChoose={selectWorkspace} />;

  const workspaceUser = {
    ...currentUser,
    role: activeWorkspace?.my_role || currentUser.role,
    isMasterAdmin: currentUser?.username === '002'
  };

  const canOpenWorkspaceSettings = ['super_admin', 'workspace_head'].includes(workspaceUser.role);

  return (
    <div className="flex h-screen overflow-hidden bg-[#1a1d21] select-text">
      <WorkspaceRail
        workspaces={workspaces}
        activeId={activeWorkspace?.id}
        unreadByWorkspace={workspaceUnread}
        canManage={isAdmin}
        onSelect={selectWorkspace}
        onCreate={() => setWorkspaceSettings(true)}
      />

      <Sidebar
        workspace={activeWorkspace}
        workspaces={workspaces}
        workspaceUnread={workspaceUnread}
        onSelectWorkspace={selectWorkspace}
        currentUser={workspaceUser}
        channels={channels}
        activeChannel={activeChannel}
        onSelectChannel={setActiveChannel}
        onStartDM={async (user) => {
          try {
            const r = await json('/api/dm/get-or-create', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                userId1: currentUser.id,
                userId2: user.id,
                workspaceId: activeWorkspace?.id
              })
            });
            setActiveChannel({ ...r, dm_user: user });
          } catch (e) {
            alert(e.message);
          }
        }}
        users={safeUsers}
        onlineUsers={onlineUsers}
        unreadCounts={unreadCounts}
        onOpenCreateChannel={() => setCreateChannel(true)}
        onOpenUserManagement={() => setUserManagement(true)}
        onOpenWorkspaceSettings={() => setWorkspaceSettings(true)}
        canOpenWorkspaceSettings={canOpenWorkspaceSettings}
        isMasterAdmin={isAdmin}
        onLogout={logout}
        unreadNotificationsCount={notifications.filter((n) => !n.is_read).length}
        onOpenNotifications={() => setNotificationsOpen(true)}
        soundMuted={soundMuted}
        onToggleSound={toggleSound}
        isOpenMobile={mobile}
        onCloseMobile={() => setMobile(false)}
      />

      <ChatArea
        currentUser={workspaceUser}
        activeChannel={activeChannel}
        messages={messages}
        channelMembers={members}
        onlineUsers={onlineUsers}
        users={safeUsers}
        onSendMessage={send}
        onDeleteMessage={deleteMessage}
        onEditMessage={editMessage}
        onToggleReaction={react}
        onOpenMembersModal={() => setMemberModal(true)}
        onOpenEditChannel={() => setEditChannel(true)}
        onToggleMobileSidebar={() => setMobile((x) => !x)}
        typingUser={activeChannel?.id ? typingByChannel[activeChannel.id] : null}
        onEmitTyping={handleEmitTyping}
      />

      <CreateChannelModal
        isOpen={createChannel}
        onClose={() => setCreateChannel(false)}
        onCreate={create}
        currentUser={workspaceUser}
        users={safeUsers}
      />

      <EditChannelModal
        isOpen={editChannel}
        onClose={() => setEditChannel(false)}
        channel={activeChannel}
        currentUser={workspaceUser}
        onUpdateChannel={updateChannel}
        onDeleteChannel={deleteChannel}
      />

      <ChannelMembersModal
        isOpen={memberModal}
        onClose={() => setMemberModal(false)}
        channel={activeChannel}
        members={members}
        allUsers={safeUsers}
        currentUser={workspaceUser}
        onAddMember={addMember}
        onRemoveMember={removeMember}
      />

      <NotificationsModal
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        notifications={notifications}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onSelectNotification={handleSelectNotification}
      />

      <UserManagementModal
        isOpen={userManagement}
        onClose={() => setUserManagement(false)}
        users={isAdmin ? directoryUsers : safeUsers}
        currentUser={currentUser}
        workspaces={workspaces}
        onRefreshUsers={() => {
          loadUsers(activeWorkspace?.id);
          if (isAdmin) loadDirectoryUsers();
        }}
      />

      <WorkspaceSettingsModal
        isOpen={workspaceSettings}
        onClose={() => setWorkspaceSettings(false)}
        currentUser={workspaceUser}
        workspaces={workspaces}
        users={isAdmin ? directoryUsers : safeUsers}
        onChanged={refreshed}
      />
    </div>
  );
}

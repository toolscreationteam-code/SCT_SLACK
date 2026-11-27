import React, { useState } from 'react';
import {
  Hash,
  Megaphone,
  Plus,
  LogOut,
  Crown,
  Shield,
  Bell,
  Search,
  MessageSquare,
  Lock,
  Settings,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { AVATAR_COLORS } from '../constants/members';

export default function Sidebar({
  workspace,
  workspaces = [],
  workspaceUnread = {},
  onSelectWorkspace,
  currentUser,
  channels = [],
  activeChannel,
  onSelectChannel,
  onStartDM,
  users = [],
  onlineUsers = [],
  unreadCounts = {},
  onOpenCreateChannel,
  onOpenUserManagement,
  onOpenWorkspaceSettings,
  canOpenWorkspaceSettings = false,
  isMasterAdmin = false,
  onLogout,
  unreadNotificationsCount = 0,
  onOpenNotifications,
  soundMuted = false,
  onToggleSound,
  isOpenMobile,
  onCloseMobile
}) {
  const [filterText, setFilterText] = useState('');

  const isAdmin = currentUser?.role === 'super_admin' || currentUser?.role === 'workspace_head';
  const canCreateChannel = !currentUser?.isMasterAdmin && currentUser?.role === 'workspace_head';

  const safeChannels = Array.isArray(channels) ? channels : [];
  const safeUsers = Array.isArray(users) ? users : [];
  const safeOnlineUsers = (Array.isArray(onlineUsers) ? onlineUsers : []).map(Number);

  const regularChannels = safeChannels.filter((c) => !c.is_direct);
  const filteredChannels = regularChannels.filter((c) =>
    (c.name || '').toLowerCase().includes(filterText.toLowerCase())
  );

  const otherUsers = currentUser?.isMasterAdmin
    ? []
    : safeUsers.filter((u) => Number(u.id) !== Number(currentUser?.id));
  const filteredOtherUsers = otherUsers.filter((u) =>
    (u.name || '').toLowerCase().includes(filterText.toLowerCase())
  );

  return (
    <>
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs md:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-[#3F0E40] text-gray-300 flex flex-col border-r border-[#522653] transition-transform duration-300 md:relative md:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* 1. Workspace Header */}
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-[#522653] bg-[#350d36]/70 backdrop-blur-sm select-none gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#ECB22E] text-[#3F0E40] flex items-center justify-center font-black text-xs shadow-sm shrink-0">
              {workspace?.icon || 'AVK'}
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-sm text-white truncate flex items-center gap-1">
                {workspace?.name || 'AVK Workspace'}
              </h2>
              <p className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {safeOnlineUsers.length} Online
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onOpenNotifications}
              className="relative p-1.5 rounded-md hover:bg-white/10 text-gray-300 hover:text-white transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#E01E5A] text-white font-bold text-[9px] flex items-center justify-center shadow">
                  {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                </span>
              )}
            </button>

            {canOpenWorkspaceSettings && (
              <button
                type="button"
                onClick={onOpenWorkspaceSettings}
                className="p-1.5 rounded-md hover:bg-white/10 text-gray-300 hover:text-white transition-colors"
                title={isMasterAdmin ? 'Master Admin Control' : 'Workspace settings'}
              >
                <Settings className="w-4 h-4" />
              </button>
            )}

            {isOpenMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 rounded-md hover:bg-white/10 text-gray-300 hover:text-white md:hidden"
                title="Close sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile Workspace Switcher (visible on < md when user has multiple workspaces) */}
        {workspaces.length > 1 && (
          <div className="flex md:hidden items-center gap-1.5 px-3 py-2 border-b border-[#522653]/70 overflow-x-auto bg-[#2D0A2E]/60">
            {workspaces.map((ws) => {
              const isSelectedWs = Number(ws.id) === Number(workspace?.id);
              const wsUnread = workspaceUnread[ws.id] || 0;
              return (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => {
                    onSelectWorkspace?.(ws);
                  }}
                  className={`relative px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 transition-colors ${
                    isSelectedWs
                      ? 'bg-[#ECB22E] text-[#3F0E40]'
                      : 'bg-[#4A154B]/70 text-gray-200 hover:bg-[#522653]'
                  }`}
                >
                  {ws.icon || ws.name.slice(0, 3)}
                  {wsUnread > 0 && !isSelectedWs && (
                    <span className="ml-1 px-1 rounded-full bg-[#E01E5A] text-white text-[9px]">
                      {wsUnread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* 2. Quick Search Bar */}
        <div className="p-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search channels or members..."
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              className="w-full bg-[#350d36]/80 text-white placeholder-gray-400 text-xs pl-8 pr-7 py-1.5 rounded-md border border-[#522653] focus:outline-none focus:border-[#ECB22E]"
            />
            {filterText && (
              <button
                type="button"
                onClick={() => setFilterText('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* 3. Navigation List (Scrollable) */}
        <div className="flex-1 overflow-y-auto px-2 space-y-4 text-xs font-medium">
          {/* CHANNELS SECTION */}
          <div>
            <div className="flex items-center justify-between px-2 py-1 text-gray-400 select-none">
              <span className="font-semibold tracking-wider uppercase text-[11px] flex items-center gap-1.5">
                Channels
              </span>
              {canCreateChannel && (
                <button
                  onClick={onOpenCreateChannel}
                  className="p-1 rounded hover:bg-white/10 text-gray-300 hover:text-white transition-colors"
                  title="Create team or channel"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="mt-1 space-y-0.5">
              {filteredChannels.map((channel) => {
                const isActive = activeChannel?.id === channel.id;
                const unreadCount = unreadCounts[channel.id] || 0;
                const isAnnouncement = Boolean(channel.is_announcement);
                const isRestricted = channel.post_permission && channel.post_permission !== 'all';

                return (
                  <button
                    key={channel.id}
                    onClick={() => {
                      onSelectChannel(channel);
                      if (onCloseMobile) onCloseMobile();
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md transition-colors text-left group ${
                      isActive
                        ? 'bg-[#1164A3] text-white font-semibold shadow-sm'
                        : 'hover:bg-[#350d36] text-gray-300 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      {isAnnouncement ? (
                        <Megaphone
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-amber-300' : 'text-amber-400'
                          }`}
                        />
                      ) : (
                        <Hash
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-white' : 'text-gray-400'
                          }`}
                        />
                      )}
                      <span className="truncate">{channel.name}</span>
                      {isRestricted && (
                        <Lock className="w-3 h-3 text-amber-300/70 shrink-0" title="Restricted posting" />
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {unreadCount > 0 && (
                        <span className="min-w-[19px] h-[19px] px-1.5 rounded-full bg-[#E01E5A] text-white font-bold text-[11px] flex items-center justify-center shadow-sm">
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* DIRECT MESSAGES (DMs) SECTION */}
          <div>
            <div className="flex items-center justify-between px-2 py-1 text-gray-400 select-none">
              <span className="font-semibold tracking-wider uppercase text-[11px] flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-blue-400" /> Direct Messages
              </span>
            </div>

            <div className="mt-1 space-y-0.5">
              {filteredOtherUsers.map((user) => {
                const isOnline = safeOnlineUsers.includes(Number(user.id));
                const minId = Math.min(Number(currentUser?.id || 0), Number(user.id));
                const maxId = Math.max(Number(currentUser?.id || 0), Number(user.id));
                const expectedDmName = `dm_${minId}_${maxId}`;

                const dmChannel = safeChannels.find(
                  (c) =>
                    c.is_direct &&
                    (Number(c.dm_user?.id) === Number(user.id) || c.name === expectedDmName)
                );

                const isSelectedDM =
                  Boolean(activeChannel?.is_direct) &&
                  (Number(activeChannel?.dm_user?.id) === Number(user.id) ||
                    activeChannel?.name === expectedDmName);

                const unreadCount = dmChannel
                  ? unreadCounts[dmChannel.id] || unreadCounts[`user_${user.id}`] || 0
                  : unreadCounts[`user_${user.id}`] || 0;

                const isUserHead = user.role === 'workspace_head' || user.role === 'hod_admin';

                return (
                  <button
                    key={user.id}
                    onClick={() => {
                      if (dmChannel) {
                        onSelectChannel({ ...dmChannel, dm_user: dmChannel.dm_user || user });
                      } else {
                        onStartDM(user);
                      }
                      if (onCloseMobile) onCloseMobile();
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md transition-colors text-left group ${
                      isSelectedDM
                        ? 'bg-[#1164A3] text-white font-semibold shadow-sm'
                        : 'hover:bg-[#350d36] text-gray-300 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 transition-all ${
                          isOnline
                            ? 'bg-emerald-400 ring-2 ring-emerald-900 shadow-[0_0_8px_rgba(52,211,153,0.9)] animate-pulse'
                            : 'bg-gray-500/60'
                        }`}
                        title={isOnline ? 'Online' : 'Offline'}
                      />
                      <span className={`truncate ${isOnline ? 'font-semibold text-white' : ''}`}>
                        {user.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {unreadCount > 0 ? (
                        <span className="min-w-[19px] h-[19px] px-1.5 rounded-full bg-[#E01E5A] text-white font-bold text-[11px] flex items-center justify-center shadow-sm">
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                      ) : (
                        <>
                          {isUserHead && <Crown className="w-3 h-3 text-amber-400" title="Workspace Leader" />}
                          {user.role === 'team_leader' && (
                            <Shield className="w-3 h-3 text-blue-400" title="Team Leader" />
                          )}
                          <span className="text-[9px] text-gray-400 group-hover:text-gray-200 max-w-[68px] truncate">
                            {user.team_name}
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Master Admin User Directory Shortcut */}
          {isMasterAdmin && (
            <div className="pt-2 border-t border-[#522653]/60">
              <button
                onClick={onOpenUserManagement}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold text-xs transition-colors"
              >
                <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Manage Users & Passwords</span>
              </button>
            </div>
          )}
        </div>

        {/* 4. Bottom Current User Bar */}
        <div className="p-3 border-t border-[#522653] bg-[#350d36]/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs text-white shadow shrink-0 ${
                AVATAR_COLORS[currentUser?.id] || 'bg-gray-600'
              }`}
            >
              {currentUser?.avatar || currentUser?.name?.slice(0, 2)}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-xs text-white truncate flex items-center gap-1">
                {currentUser?.name}
                {isAdmin && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
              </p>
              <p className="text-[10px] text-gray-400 truncate">
                {currentUser?.role === 'super_admin'
                  ? 'Master Admin'
                  : currentUser?.role === 'workspace_head'
                  ? 'Workspace Leader'
                  : currentUser?.role === 'team_leader'
                  ? `Leader (${currentUser?.team_name})`
                  : currentUser?.team_name}
              </p>
            </div>
          </div>

          {/* Sound & Logout Actions */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              className="p-1.5 rounded-md hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
              title={soundMuted ? 'Unmute notification sound' : 'Mute notification sound'}
            >
              {soundMuted ? <VolumeX className="w-4 h-4 text-gray-500" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="p-1.5 rounded-md hover:bg-red-500/20 text-gray-400 hover:text-red-300 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

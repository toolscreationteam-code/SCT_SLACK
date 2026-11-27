import React, { useState } from 'react';
import { X, Users, UserPlus, Trash2, Crown, Shield } from 'lucide-react';
import { AVATAR_COLORS } from '../constants/members';

export default function ChannelMembersModal({
  isOpen,
  onClose,
  channel,
  members = [],
  allUsers = [],
  currentUser,
  onAddMember,
  onRemoveMember
}) {
  const [selectedUserToAdd, setSelectedUserToAdd] = useState('');

  if (!isOpen || !channel) return null;

  const isAdmin = currentUser?.role === 'super_admin' || currentUser?.role === 'workspace_head';
  const isChannelLeader = Number(channel.leader_user_id) === Number(currentUser?.id);
  const canManage = isAdmin || isChannelLeader;

  const safeMembers = Array.isArray(members) ? members : [];
  const safeAllUsers = Array.isArray(allUsers) ? allUsers : [];

  const memberIds = new Set(safeMembers.map((m) => Number(m.id)));
  const nonMembers = safeAllUsers.filter((u) => !memberIds.has(Number(u.id)));

  const handleAdd = (e) => {
    e.preventDefault();
    if (!selectedUserToAdd) return;
    onAddMember(Number(selectedUserToAdd));
    setSelectedUserToAdd('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#222529] border border-[#383C40] rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#383C40] flex items-center justify-between bg-[#1E2124]">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-400" />
            <div>
              <h3 className="font-bold text-base text-white">#{channel.name} Members</h3>
              <p className="text-[11px] text-gray-400">
                {safeMembers.length} {safeMembers.length === 1 ? 'member' : 'members'} in channel
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-gray-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {canManage && nonMembers.length > 0 && (
            <form onSubmit={handleAdd} className="flex gap-2">
              <select
                value={selectedUserToAdd}
                onChange={(e) => setSelectedUserToAdd(e.target.value)}
                className="flex-1 bg-[#1A1D21] border border-[#383C40] text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-blue-400"
              >
                <option value="">+ Add a team member...</option>
                {nonMembers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.team_name})
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={!selectedUserToAdd}
                className="px-3 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" /> Add
              </button>
            </form>
          )}

          {/* Members List */}
          <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
            {safeMembers.map((member) => {
              const isMemberAdmin =
                member.role === 'hod_admin' || member.role === 'workspace_head';
              const isMemberLeader = member.role === 'team_leader';
              const isMe = Number(member.id) === Number(currentUser?.id);

              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-[#1A1D21] border border-[#2D3136]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded flex items-center justify-center font-bold text-xs text-white shrink-0 ${
                        AVATAR_COLORS[member.id] || 'bg-gray-600'
                      }`}
                    >
                      {member.avatar || member.name?.slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate flex items-center gap-1">
                        {member.name}
                        {isMe && <span className="text-[10px] text-gray-400 font-normal">(You)</span>}
                      </p>
                      <p className="text-[10px] text-gray-400 truncate">{member.team_name}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isMemberAdmin && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300">
                        <Crown className="w-3 h-3" /> Leader
                      </span>
                    )}
                    {isMemberLeader && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-blue-500/20 text-blue-300">
                        <Shield className="w-3 h-3" /> Team Lead
                      </span>
                    )}

                    {canManage && !isMemberAdmin && !isMe && (
                      <button
                        type="button"
                        onClick={() => onRemoveMember(member.id)}
                        className="p-1 text-gray-500 hover:text-red-400 rounded transition-colors"
                        title="Remove member from channel"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#383C40] bg-[#1E2124] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#2C3136] hover:bg-[#383C40] text-gray-300 hover:text-white"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

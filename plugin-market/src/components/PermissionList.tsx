import {
  Bell,
  Clock,
  Globe,
  HardDrive,
  Key,
  Monitor,
  Pencil,
  Save,
  Shield,
  Terminal,
} from 'lucide-react';

interface PermissionListProps {
  permissions: string[];
}

const permissionMeta: Record<
  string,
  { label: string; description: string; icon: React.ComponentType<{ size?: number }>; sensitive?: boolean }
> = {
  notification: {
    label: '系统通知',
    description: '发送桌面通知',
    icon: Bell,
  },
  timer: {
    label: '定时任务',
    description: '设置定时/循环任务',
    icon: Clock,
  },
  network: {
    label: '网络访问',
    description: '发起 HTTP 请求',
    icon: Globe,
  },
  'pet.state.read': {
    label: '读取宠物状态',
    description: '读取宠物心情、能量等状态',
    icon: Monitor,
  },
  'pet.state.write': {
    label: '修改宠物状态',
    description: '修改宠物心情、动作等状态',
    icon: Pencil,
  },
  storage: {
    label: '本地存储',
    description: '读写插件私有配置',
    icon: Save,
  },
  shell: {
    label: '执行命令',
    description: '执行外部命令（敏感权限）',
    icon: Terminal,
    sensitive: true,
  },
  'filesystem.read': {
    label: '读取文件',
    description: '读取指定路径文件',
    icon: HardDrive,
  },
  'filesystem.write': {
    label: '写入文件',
    description: '写入指定路径文件',
    icon: HardDrive,
  },
};

export function PermissionList({ permissions }: PermissionListProps) {
  if (permissions.length === 0) {
    return <p className="permission-empty">该插件不需要特殊权限</p>;
  }

  return (
    <ul className="permission-list">
      {permissions.map((permission) => {
        const meta = permissionMeta[permission] || {
          label: permission,
          description: '自定义权限',
          icon: Key,
          sensitive: true,
        };
        const Icon = meta.icon;
        return (
          <li key={permission} className={`permission-item ${meta.sensitive ? 'sensitive' : ''}`}>
            <Icon size={18} aria-hidden="true" />
            <div className="permission-info">
              <span className="permission-label">{meta.label}</span>
              <span className="permission-desc">{meta.description}</span>
            </div>
            {meta.sensitive && (
              <span className="permission-badge">
                <Shield size={12} aria-hidden="true" />
                敏感
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

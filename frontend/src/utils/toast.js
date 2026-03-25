import { createVNode, render } from 'vue';
import Toast from '../components/Toast.vue';

// 创建挂载容器
const container = document.createElement('div');
document.body.appendChild(container);

// 定义toast方法
const toast = (options) => {
  // 默认配置
  const defaultOptions = {
    message: '',
    type: 'info',
    duration: 3000,
    top: 20
  };

  const finalOptions = { ...defaultOptions, ...(typeof options === 'string' ? { message: options } : options) };

  // 创建虚拟节点
  const vnode = createVNode(Toast, finalOptions);

  // 渲染组件
  render(vnode, container);

  // 组件关闭后清理
  vnode.props.onClose = () => {
    render(null, container);
  };
};

// 快捷方法
toast.success = (message, duration = 3000) => {
  toast({ message, type: 'success', duration });
};

toast.error = (message, duration = 3000) => {
  toast({ message, type: 'error', duration });
};

toast.info = (message, duration = 3000) => {
  toast({ message, type: 'info', duration });
};

export default toast;
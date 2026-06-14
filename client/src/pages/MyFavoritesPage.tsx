import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { favoriteApi, orderApi } from '../api';
import { Favorite, CATEGORY_LABELS, CATEGORY_ICONS } from '../types';

export default function MyFavoritesPage() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [orderFavId, setOrderFavId] = useState<number | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const load = () => {
    setLoading(true);
    favoriteApi.list().then(setFavorites).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleRemove = async (equipmentId: number) => {
    if (!confirm('确认取消收藏？')) return;
    try {
      await favoriteApi.remove(equipmentId);
      load();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleQuickOrder = async (fav: Favorite) => {
    if (!startDate || !endDate) {
      alert('请选择租期');
      return;
    }
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    if (days <= 0) {
      alert('租期至少为1天');
      return;
    }
    if (fav.stock <= 0) {
      alert('该装备已无库存');
      return;
    }
    try {
      await orderApi.create({ equipment_id: fav.equipment_id, start_date: startDate, end_date: endDate });
      alert('下单成功！可在"我的租赁"中查看订单');
      setOrderFavId(null);
      setStartDate('');
      setEndDate('');
      load();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const calcDays = () => {
    if (!startDate || !endDate) return 0;
    const diff = new Date(endDate).getTime() - new Date(startDate).getTime();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const days = calcDays();

  return (
    <div className="container">
      <div className="page-header">
        <h1>我的收藏</h1>
        <p>管理您收藏的装备，快速下单租赁</p>
      </div>

      {loading ? (
        <div className="empty-state"><p>加载中...</p></div>
      ) : favorites.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">❤️</div>
          <p>暂无收藏的装备</p>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/')}>去装备库看看</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {favorites.map(fav => (
            <div className="card" key={fav.id}>
              <div className="flex-between mb-8">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 24 }}>{CATEGORY_ICONS[fav.category] || '🎒'}</span>
                  <div>
                    <div style={{ fontWeight: 600 }}>{fav.name}</div>
                    <div style={{ fontSize: 12, color: '#999' }}>{fav.brand} · {CATEGORY_LABELS[fav.category]}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="price-big" style={{ fontSize: 18 }}>¥{fav.daily_rate}<small>/天</small></span>
                  <span className={`gear-card-stock ${fav.stock <= 0 ? 'empty' : ''}`} style={{ fontSize: 13 }}>
                    {fav.stock > 0 ? `库存 ${fav.stock}` : '已借完'}
                  </span>
                </div>
              </div>

              {orderFavId === fav.equipment_id ? (
                <div style={{ background: '#f6ffed', padding: 16, borderRadius: 8, marginTop: 12 }}>
                  <div style={{ fontWeight: 600, marginBottom: 12 }}>快速下单</div>
                  <div className="form-row" style={{ marginBottom: 12 }}>
                    <div className="form-group">
                      <label>开始日期 <span className="required">*</span></label>
                      <input className="form-input" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>结束日期 <span className="required">*</span></label>
                      <input className="form-input" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
                    </div>
                  </div>
                  {days > 0 && (
                    <div style={{ marginBottom: 12, fontSize: 14, color: '#666' }}>
                      租期 {days} 天，租金 ¥{fav.daily_rate} × {days} = ¥{fav.daily_rate * days}，押金 ¥{fav.deposit}
                      <span style={{ color: '#f5222d', fontWeight: 700, marginLeft: 8 }}>合计 ¥{fav.daily_rate * days + fav.deposit}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button className="btn btn-default btn-sm" onClick={() => { setOrderFavId(null); setStartDate(''); setEndDate(''); }}>取消</button>
                    <button className="btn btn-primary btn-sm" onClick={() => handleQuickOrder(fav)} disabled={fav.stock <= 0}>
                      确认下单
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
                  <button className="btn btn-default btn-sm" onClick={() => navigate(`/gear/${fav.equipment_id}`)}>查看详情</button>
                  {fav.stock > 0 && (
                    <button className="btn btn-primary btn-sm" onClick={() => setOrderFavId(fav.equipment_id)}>快速下单</button>
                  )}
                  <button className="btn btn-danger btn-sm" onClick={() => handleRemove(fav.equipment_id)}>取消收藏</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

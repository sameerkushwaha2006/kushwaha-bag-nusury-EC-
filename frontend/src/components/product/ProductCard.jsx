import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
const PLACEHOLDER = 'https://via.placeholder.com/300x300?text=🌿+Plant';
const Stars = ({ r }) => '★'.repeat(Math.round(r)) + '☆'.repeat(5 - Math.round(r));

export default function ProductCard({ product }) {
  const { addToCart, isInCart } = useCart();
  const navigate = useNavigate();
  const price = product.discountPrice > 0 ? product.discountPrice : product.price;
  const discount = product.discountPrice > 0 ? Math.round((1 - product.discountPrice / product.price) * 100) : 0;
  const outOfStock = product.stock === 0;
  const lowStock = !outOfStock && product.stock <= product.stockThreshold;

  return (
    <div style={{background:'#fff',borderRadius:14,overflow:'hidden',boxShadow:'0 2px 12px rgba(30,80,30,.08)',cursor:'pointer',transition:'transform .2s,box-shadow .2s',position:'relative'}}
      onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-4px)';e.currentTarget.style.boxShadow='0 8px 24px rgba(30,80,30,.15)'}}
      onMouseLeave={e=>{e.currentTarget.style.transform='none';e.currentTarget.style.boxShadow='0 2px 12px rgba(30,80,30,.08)'}}>
      {/* Badges */}
      <div style={{position:'absolute',top:8,left:8,zIndex:2,display:'flex',flexDirection:'column',gap:4}}>
        {product.badge && <span className={`badge badge-${product.badge}`}>{product.badge}</span>}
        {discount > 0 && <span className="badge" style={{background:'#e53935',color:'#fff'}}>{discount}% OFF</span>}
      </div>
      {outOfStock && (
        <div style={{position:'absolute',inset:0,background:'rgba(0,0,0,.45)',zIndex:3,display:'flex',alignItems:'center',justifyContent:'center',borderRadius:14}}>
          <span style={{color:'#fff',fontWeight:700,fontSize:15,background:'rgba(0,0,0,.6)',padding:'6px 16px',borderRadius:50}}>Out of Stock</span>
        </div>
      )}
      {/* Image */}
      <div onClick={() => navigate(`/product/${product._id}`)} style={{height:200,overflow:'hidden',background:'#f0f7f0'}}>
        <img src={product.images?.[0] || PLACEHOLDER} alt={product.name} style={{width:'100%',height:'100%',objectFit:'cover'}} onError={e=>e.target.src=PLACEHOLDER} />
      </div>
      {/* Info */}
      <div style={{padding:'12px 14px'}}>
        {lowStock && <p style={{fontSize:11,color:'#e65100',fontWeight:600,marginBottom:4}}>⚠️ Sirf {product.stock} bacha!</p>}
        <div onClick={() => navigate(`/product/${product._id}`)}>
          <p style={{fontSize:13,fontWeight:700,color:'#1a2e1c',marginBottom:2,lineHeight:1.3}}>{product.name}</p>
          {product.nameHindi && <p style={{fontSize:11,color:'#6a8a6c',marginBottom:6}}>{product.nameHindi}</p>}
          <div className="stars" style={{fontSize:12,marginBottom:6}}><Stars r={product.ratings||0}/> <span style={{color:'#999',fontSize:11}}>({product.numReviews||0})</span></div>
          <div style={{display:'flex',alignItems:'center',gap:8}}>
            <span style={{fontSize:16,fontWeight:800,color:'#2d6a35'}}>₹{price}</span>
            {discount > 0 && <span style={{fontSize:12,color:'#999',textDecoration:'line-through'}}>₹{product.price}</span>}
          </div>
        </div>
        {!outOfStock && (
          <button onClick={() => addToCart(product)} style={{marginTop:10,width:'100%',padding:'8px',background: isInCart(product._id) ?'#e8f5e9':'#2d6a35',color:isInCart(product._id)?'#2d6a35':'#fff',border:`2px solid ${isInCart(product._id)?'#2d6a35':'transparent'}`,borderRadius:8,fontWeight:700,fontSize:12,cursor:'pointer'}}>
            {isInCart(product._id) ? '✓ Added' : '+ Cart mein dalo'}
          </button>
        )}
      </div>
    </div>
  );
}

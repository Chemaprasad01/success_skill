import React, { useEffect, useState } from 'react';
import { supabase, configured } from './supabase';

const money = n => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n || 0);
const ranks = ['Platinum','Silver','Gold','Diamond','Crown'];

export default function App(){
  const [session,setSession] = useState(null);
  const [showSubscriptionPackage, setShowSubscriptionPackage] = useState(false);
  const [profile,setProfile] = useState(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [product,setProduct] = useState(null);
  const [orders,setOrders] = useState([]);
  const [commissions,setCommissions] = useState([]);
  const [referrals,setReferrals] = useState([]);
  const [adminOrders,setAdminOrders] = useState([]);
  const [email,setEmail] = useState('');
  const [cashfreePhone, setCashfreePhone] = useState('');
  const [password,setPassword] = useState('');
  const [resetMode, setResetMode] = useState(false);
const [recoveryReady, setRecoveryReady] = useState(false);
const [newPassword, setNewPassword] = useState('');
  const [fullName,setFullName] = useState('');
  const [referral,setReferral] = useState(new URLSearchParams(location.search).get('ref') || '');
  const [mode,setMode] = useState('login');
  const [message,setMessage] = useState('');
  const [signupSuccess, setSignupSuccess] = useState(false);
  const [busy,setBusy] = useState(false);
  const [walletTransactions, setWalletTransactions] = useState([]);
  const [rankUpgrades, setRankUpgrades] = useState([]);
  const [rankAchievements, setRankAchievements] = useState([]);
const [withdrawals, setWithdrawals] = useState([]);
const [withdrawalDebits, setWithdrawalDebits] = useState([]);
const [adminWithdrawals, setAdminWithdrawals] = useState([]);
const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawOtp, setWithdrawOtp] = useState('');
const [otpSent, setOtpSent] = useState(false);
const [payoutMethod, setPayoutMethod] = useState('upi');
const [upiId, setUpiId] = useState('');
const [accountHolder, setAccountHolder] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');
const [accountNumber, setAccountNumber] = useState('');
const [ifsc, setIfsc] = useState('');
const [payoutReferences, setPayoutReferences] = useState({});
  // Customer Support & Complaint System
const [supportTickets, setSupportTickets] = useState([]);
const [selectedTicket, setSelectedTicket] = useState(null);
const [ticketReplies, setTicketReplies] = useState([]);
const [ticketCategory, setTicketCategory] = useState('Membership and payments');
const [ticketSubject, setTicketSubject] = useState('');
const [ticketComplaint, setTicketComplaint] = useState('');
const [ticketReply, setTicketReply] = useState('');
const [ticketBusy, setTicketBusy] = useState(false);
  // Admin complaint filters
const [adminTicketStatusFilter, setAdminTicketStatusFilter] = useState('All');
const [adminTicketCategoryFilter, setAdminTicketCategoryFilter] = useState('All');
const mySupportTickets = supportTickets.filter(
  ticket => ticket.member_id === session?.user?.id
);  
  const filteredAdminTickets = supportTickets
  .filter(ticket =>
    adminTicketStatusFilter === 'All' ||
    ticket.status === adminTicketStatusFilter
  )
  .filter(ticket =>
    adminTicketCategoryFilter === 'All' ||
    ticket.category === adminTicketCategoryFilter
  )
  .sort((a, b) => {
    const priority = {
      'Submitted': 1,
      'In Review': 2,
      'Replied': 3,
      'Resolved': 4
    };

    return (priority[a.status] || 5) - (priority[b.status] || 5) ||
      new Date(b.created_at) - new Date(a.created_at);
  });


  useEffect(() => {
  if (!configured) return;

  async function checkFreeMembership(currentSession) {
    if (!currentSession) return;

    const { data, error } = await supabase.rpc(
      'claim_free_membership'
    );

    if (error) {
      console.error('Free membership check:', error.message);
      return;
    }

    if (data?.success) {
      setSession({ ...currentSession });
    }
  }

  supabase.auth.getSession().then(async ({ data }) => {
    const currentSession = data.session;
    setSession(currentSession);

    if (currentSession) {
      await checkFreeMembership(currentSession);
    }
  });

  const {
    data: { subscription }
  } = supabase.auth.onAuthStateChange((event, s) => {
    setSession(s);

    if (event === 'PASSWORD_RECOVERY') {
      setRecoveryReady(true);
    }

    if (event === 'SIGNED_IN' && s) {
      setTimeout(() => {
        checkFreeMembership(s);
      }, 0);
    }
  });

  return () => subscription.unsubscribe();
}, []);
  useEffect(()=>{ if(session) load(); else {setProfile(null);setOrders([]);setCommissions([])} },[session])

async function load() {
  try {
    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError) throw authError;
    if (!user) throw new Error('No authenticated user found.');

    const uid = user.id;

    const [
      { data: p, error: profileError },
      { data: o, error: ordersError },
      { data: c, error: commissionError },
      { data: refs, error: referralError }
    ] = await Promise.all([
      supabase.from('profiles')
        .select('*')
        .eq('id', uid)
        .single(),

      supabase.from('course_purchases')
        .select('id,customer_id,course_name,amount_paise,status,retail_status,created_at,provider_payment_id')
        .eq('customer_id', uid)
        .order('created_at', { ascending: false }),

      supabase.from('commission_events')
        .select('id,referrer_id,customer_id,commission_paise,sequence_number,payout_destination,customer_rank,created_at,source_type')
        .eq('referrer_id', uid)
        .order('created_at', { ascending: false }),

      supabase.rpc('get_my_referrals'),

    ]);

    if (profileError) throw profileError;
    if (ordersError) throw ordersError;
    if (commissionError) throw commissionError;
    if (referralError) throw referralError;

setProfile(p); 
    setOrders(o || []);
    setCommissions(c || []);
    setReferrals(refs || []);
    let ticketQuery = supabase
  .from('support_tickets')
  .select('id, ticket_number, member_id, category, subject, complaint, status, created_at, updated_at');

if (p.role !== 'admin') {
  ticketQuery = ticketQuery.eq('member_id', uid);
}

const { data: ticketData, error: ticketError } =
  await ticketQuery.order('created_at', { ascending: false });

if (ticketError) throw ticketError;

setSupportTickets(ticketData || []);
    const { data: walletData, error: walletError } = await supabase
  .from('wallet_ledger')
  .select('id, member_id, commission_event_id, wallet_type, amount_paise, created_at')
  .eq('member_id', uid)
  .order('created_at', { ascending: false });

if (walletError) throw walletError;
setWalletTransactions(walletData || []);

const { data: upgradeData, error: upgradeError } = await supabase
  .from('rank_upgrades')
  .select('id, customer_id, previous_rank, new_rank, amount_paise, status, verified_at, created_at')
  .eq('customer_id', uid)
  .order('created_at', { ascending: false });

if (upgradeError) throw upgradeError;
setRankUpgrades(upgradeData || []); 
    const { data: achievementData, error: achievementError } = await supabase
  .from('member_rank_achievements')
  .select('achieved_rank, achieved_credit_paise, achieved_at')
  .eq('member_id', uid);

if (achievementError) throw achievementError;

setRankAchievements(achievementData || []);
    
const { data: withdrawalData, error: withdrawalError } = await supabase
  .from('withdrawal_requests')
  .select('id, amount_paise, payout_method, status, admin_note, created_at, reviewed_at, paid_at')
  .eq('member_id', uid)
  .order('created_at', { ascending: false });

if (withdrawalError) throw withdrawalError;
setWithdrawals(withdrawalData || []);

const { data: debitData, error: debitError } = await supabase
  .from('withdrawal_debits')
  .select('id, withdrawal_request_id, amount_paise, paid_at')
  .eq('member_id', uid);

if (debitError) throw debitError;
setWithdrawalDebits(debitData || []);

if (p.role === 'admin') {
  const { data: allWithdrawals, error: allWithdrawalError } =
    await supabase
      .from('withdrawal_requests')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

  if (allWithdrawalError) throw allWithdrawalError;
  setAdminWithdrawals(allWithdrawals || []);
} else {
  setAdminWithdrawals([]);
}


    if (p.role === 'admin') {
      const { data: all, error: adminError } =
        await supabase.from('course_purchases')
          .select('id,customer_id,course_name,amount_paise,status,retail_status,created_at,provider_payment_id')
          .order('created_at', { ascending: false })
          .limit(100);

      if (adminError) throw adminError;

      setAdminOrders(all || []);
    } else {
      setAdminOrders([]);
    }

    setMessage('');

  } catch (error) {
    console.error('Dashboard loading error:', error);
    setMessage(error.message || 'Dashboard loading failed.');
  }
}

async function submitSupportTicket(e) {
  e.preventDefault();

  if (!session?.user?.id) {
    setMessage('Please login first.');
    return;
  }

  if (ticketSubject.trim().length < 3 || ticketComplaint.trim().length < 10) {
    setMessage('Subject must be at least 3 characters and complaint at least 10 characters.');
    return;
  }

  setTicketBusy(true);
  setMessage('');

  try {
    const { data, error } = await supabase
      .from('support_tickets')
      .insert({
        member_id: session.user.id,
        category: ticketCategory,
        subject: ticketSubject.trim(),
        complaint: ticketComplaint.trim()
      })
      .select()
      .single();

    if (error) throw error;

    setTicketSubject('');
    setTicketComplaint('');
    setTicketCategory('Membership and payments');

    setMessage(`Complaint submitted successfully! Your Ticket ID is #${data.ticket_number}.`);

    await load();
  } catch (error) {
    setMessage(error.message || 'Unable to submit complaint.');
  } finally {
    setTicketBusy(false);
  }
}
  async function loadTicketReplies(ticket) {
  setSelectedTicket(ticket);
  setTicketReplies([]);

  try {
    const { data, error } = await supabase
      .from('support_ticket_replies')
      .select('id, ticket_id, sender_id, message, created_at')
      .eq('ticket_id', ticket.id)
      .order('created_at', { ascending: true });

    if (error) throw error;

    setTicketReplies(data || []);
  } catch (error) {
    setMessage(error.message || 'Unable to load complaint conversation.');
  }
  }
  async function sendTicketReply(e) {
  e.preventDefault();

  if (!selectedTicket || !session?.user?.id || !ticketReply.trim()) {
    return;
  }

  setTicketBusy(true);
  setMessage('');

  try {
    const { error } = await supabase
      .from('support_ticket_replies')
      .insert({
        ticket_id: selectedTicket.id,
        sender_id: session.user.id,
        message: ticketReply.trim()
      });

    if (error) throw error;

    if (profile?.role === 'admin') {
      const { error: statusError } = await supabase
        .from('support_tickets')
        .update({
          status: 'Replied',
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedTicket.id);

      if (statusError) throw statusError;
    }

    setTicketReply('');
    await loadTicketReplies(selectedTicket);
    await load();

    setMessage('Reply sent successfully.');
  } catch (error) {
    setMessage(error.message || 'Unable to send reply.');
  } finally {
    setTicketBusy(false);
  }
  }
  async function updateTicketStatus(ticketId, status) {
  if (profile?.role !== 'admin') return;

  try {
    const { error } = await supabase
      .from('support_tickets')
      .update({
        status,
        updated_at: new Date().toISOString()
      })
      .eq('id', ticketId);

    if (error) throw error;

    setMessage('Complaint status updated successfully.');

    await load();

    if (selectedTicket?.id === ticketId) {
      setSelectedTicket(prev => ({ ...prev, status }));
    }
  } catch (error) {
    setMessage(error.message || 'Unable to update complaint status.');
  }
  }
  
async function uploadAvatar(file) {
  if (!file || !session?.user?.id) return;

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    setMessage('Please choose a JPG, PNG or WEBP image.');
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    setMessage('Photo must be 2 MB or smaller.');
    return;
  }

  setAvatarBusy(true);
  setMessage('');

  try {
    const path = `${session.user.id}/avatar`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(path, file, {
        upsert: true,
        contentType: file.type,
        cacheControl: '3600'
      });

    if (uploadError) throw uploadError;
    console.log('AVATAR STORAGE UPLOAD SUCCESS');

    const { data } = supabase.storage
      .from('avatars')
      .getPublicUrl(path);

    const avatarUrl = `${data.publicUrl}?t=${Date.now()}`;

    console.log('Logged-in user ID:', session.user.id);
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: avatarUrl })
      .eq('id', session.user.id);

    if (updateError) throw updateError;

    setProfile(previous => ({ ...previous, avatar_url: avatarUrl }));
    setMessage('Profile photo updated successfully.');
  } catch (error) {
  console.error('AVATAR ERROR DETAILS:', error);

  setMessage(
    `Error: ${error.message} | Code: ${error.code || 'N/A'} | Details: ${error.details || 'N/A'}`
  );
  }
 finally {
    setAvatarBusy(false);
  }
}


async function removeAvatar() {
  if (!session?.user?.id) return;

  setAvatarBusy(true);
  setMessage('');

  try {
    const path = `${session.user.id}/avatar`;

    const { error: storageError } = await supabase.storage
      .from('avatars')
      .remove([path]);

    if (storageError) throw storageError;

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: null })
      .eq('id', session.user.id);

    if (updateError) throw updateError;

    setProfile(previous => ({ ...previous, avatar_url: null }));
    setMessage('Profile photo removed.');
  } catch (error) {
    console.error('AVATAR REMOVE ERROR:', error);

    setMessage(
      `Error: ${error.message} | Code: ${error.code || 'N/A'}`
    );
  } finally {
    setAvatarBusy(false);
  }
}

async function sendPasswordReset(e) {
  e.preventDefault();
  setBusy(true);
  setMessage('');

  try {
    if (!email.trim()) {
      throw new Error('Please enter your registered email address.');
    }

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: window.location.origin
      }
    );

    if (error) throw error;

    setMessage('If an account exists for this email, a password reset link has been sent. Please check your inbox.');
  } catch (error) {
    setMessage(error.message || 'Could not send password reset email.');
  } finally {
    setBusy(false);
  }
}
async function updatePassword(e) {
  e.preventDefault();
  setBusy(true);
  setMessage('');

  try {
    if (newPassword.length < 8) {
      throw new Error('Password must contain at least 8 characters.');
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword
    });

    if (error) throw error;

    await supabase.auth.signOut();

    setNewPassword('');
    setPassword('');
    setResetMode(false);
    setRecoveryReady(false);
    setMode('login');
    setMessage('Password updated successfully. Please log in with your new password.');

  } catch (error) {
    setMessage(error.message || 'Could not update password.');
  } finally {
    setBusy(false);
  }
}
  
async function authSubmit(e) {
    e.preventDefault(); setBusy(true); setMessage('');
    try{
      if(mode==='signup'){
        if (!fullName.trim()) {
  throw new Error('Please enter your full name.');
}

if (!referral.trim()) {
  throw new Error('Referral code is required.');
}
        const {error} = await supabase.auth.signUp({email,password,options:{data:{full_name:fullName,referral_code:referral.trim()||null}}});
        if(error) throw error;
        setMessage('');
setMode('login');
setSignupSuccess(true);
      }else{
        const {error} = await supabase.auth.signInWithPassword({email,password});
        if(error) throw error;
      }
    }catch(e){
  const errorMessage = e.message || '';

  if (errorMessage.toLowerCase().includes('database error saving new user')) {
    setMessage('Invalid referral code. Please check the code and try again.');
  } else {
    setMessage(errorMessage);
  }
} finally {
  setBusy(false);
    } 
  }

  async function loadRazorpay(){
    if(window.Razorpay) return true;
    return await new Promise(resolve=>{
      const script=document.createElement('script');
      script.src='https://checkout.razorpay.com/v1/checkout.js';
      script.onload=()=>resolve(true); script.onerror=()=>resolve(false);
      document.body.appendChild(script);
    });
  }
  async function placeOrder(){
    if (orders.some(
  o => String(o.status || '').toLowerCase() === 'verified'
)) {
  setMessage('You have already purchased the eBook. Another purchase is not allowed.');
  return;
    }
    setBusy(true); setMessage('Preparing secure checkout…');
    try{
      const loaded=await loadRazorpay();
      if(!loaded) throw new Error('Could not load Razorpay Checkout. Check your internet connection and retry.');
      const {data:orderData,error}=await supabase.functions.invoke('create_razorpay_order');
      if(error) throw error;
      if(!orderData?.order_id || !orderData?.key_id || !orderData?.local_order_id) throw new Error(orderData?.error || 'Could not create payment order.');
      const checkout=new window.Razorpay({
        key:orderData.key_id, amount:orderData.amount, currency:'INR', name:'DREAMERS SUCCESS SKILL',
        description:'SUCCESS SKILL eBook', order_id:orderData.order_id,
        prefill:{name:profile?.full_name||'',email:session.user.email||''},
        theme:{color:'#182b45'},
        handler:async response=>{
          setBusy(true); setMessage('Verifying payment securely…');
          try{
            const {data,error}=await supabase.functions.invoke('verify-razorpay-payment',{body:{local_order_id:orderData.local_order_id,razorpay_order_id:response.razorpay_order_id,razorpay_payment_id:response.razorpay_payment_id,razorpay_signature:response.razorpay_signature}});
            if(error) throw error;
            if(!data?.verified) throw new Error(data?.error||'Payment is not yet captured. Please wait for confirmation.');
            setMessage('Payment verified! Your eBook download is now unlocked.');
            await load();
          }catch(err){setMessage(err.message||'Payment verification is pending. The secure webhook will update your order after capture.');await load();}
          finally{setBusy(false);}
        },
        modal:{ondismiss:()=>{setBusy(false);setMessage('Checkout closed. If you completed payment, your order will update after Razorpay confirms it.');load();}}
      });
      checkout.on('payment.failed',response=>{setBusy(false);setMessage(response?.error?.description||'Payment failed. Please try again.');});
      setBusy(false); setMessage('Complete your payment in Razorpay Checkout.'); checkout.open();
    }catch(e){setBusy(false);setMessage(e.message||'Could not start checkout.');}
  }
  
  async function loadCashfree() {
    if (window.Cashfree) return true;

    return await new Promise(resolve => {
      const script = document.createElement('script');
      script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
      script.onload = () => resolve(!!window.Cashfree);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }

  async function placeCashfreeOrder() {
    if (orders.some(
      o => String(o.status || '').toLowerCase() === 'verified'
    )) {
      setMessage('You have already purchased the eBook. Another purchase is not allowed.');
      return;
    }

    const phone = String(cashfreePhone || '').replace(/\D/g, '');

    if (!/^\d{10}$/.test(phone)) {
      setMessage('Please enter a valid 10-digit mobile number.');
      return;
    }

    setBusy(true);
    setMessage('Preparing secure Cashfree checkout…');

    try {
      const loaded = await loadCashfree();

      if (!loaded) {
        throw new Error('Could not load Cashfree Checkout. Check your internet connection.');
      }

      const { data: orderData, error } =
        await supabase.functions.invoke('cashfree-create-order', {
          body: { phone }
        });

      if (error) throw error;

      if (
        !orderData?.payment_session_id ||
        !orderData?.order_id
      ) {
        throw new Error(
          orderData?.error || 'Could not create Cashfree payment order.'
        );
      }

      const cashfree = window.Cashfree({
  mode: 'production'
});

      setBusy(false);
      setMessage('Complete your payment in Cashfree Checkout.');

      const result = await cashfree.checkout({
        paymentSessionId: orderData.payment_session_id,
        redirectTarget: '_modal'
      });

      setBusy(true);
      setMessage('Checking payment status securely…');

      const { data, error: verifyError } =
        await supabase.functions.invoke('cashfree-verify-payment', {
          body: {
            order_id: orderData.order_id
          }
        });

      if (verifyError) throw verifyError;

      if (data?.verified === true) {
        setMessage('Payment verified! Your eBook membership is activated.');
        await load();
      } else {
        setMessage(
          data?.message ||
          result?.error?.message ||
          'Payment is not yet confirmed. Please wait and check your order.'
        );
        await load();
      }
    } catch (e) {
      setMessage(
        e.message ||
        'Cashfree payment verification is pending. Please check your order before trying again.'
      );
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function downloadBook(){
    setBusy(true); setMessage('');
    try{
      const {data,error} = await supabase.functions.invoke('download-ebook');
      if(error) throw error;
      if(!data?.download_url) throw new Error(data?.error || 'Download is not available yet.')
      window.open(data.download_url,'_blank','noopener,noreferrer'); 
    }catch(e){setMessage(e.message || 'Download failed.')}
    finally{setBusy(false)}
  }
  async function updateOrder(id, retailStatus) {
  setBusy(true);
  setMessage('');

  try {
    const { error } = await supabase
      .from('course_purchases')
      .update({ retail_status: retailStatus })
      .eq('id', id)
      .eq('status', 'verified');

    if (error) throw error;

    setMessage(`Retail sale ${retailStatus} successfully.`);
    await load();
  } catch (error) {
    setMessage(error.message || 'Could not update retail status.');
  } finally {
    setBusy(false);
  }
  } 

const mainWalletCredits = walletTransactions
  .filter(t => t.wallet_type === 'withdrawable')
  .reduce((sum, t) => sum + Number(t.amount_paise || 0), 0);

const paidWithdrawals = withdrawalDebits
  .reduce((sum, d) => sum + Number(d.amount_paise || 0), 0);

const reservedWithdrawals = withdrawals
  .filter(w => ['pending', 'approved'].includes(w.status))
  .reduce((sum, w) => sum + Number(w.amount_paise || 0), 0);

const mainWalletAvailable = Math.max(
  0,
  mainWalletCredits - paidWithdrawals - reservedWithdrawals
);

const transactionHistory = [
  ...walletTransactions.map(t => ({
    id: `wallet-${t.id}`,
    date: t.created_at,
    title: t.wallet_type === 'self_upgrade'
      ? 'Rank Upgrade Credit'
      : 'Main Wallet Credit',
    wallet: t.wallet_type === 'self_upgrade'
      ? 'Rank Upgrade Credit'
      : 'Main Wallet',
    amount: Number(t.amount_paise || 0),
    direction: 'credit',
    status: 'Completed'
  })),

  ...withdrawalDebits.map(d => {
    const relatedWithdrawal = withdrawals.find(
      w => w.id === d.withdrawal_request_id
    );

    return {
      id: `debit-${d.id}`,
      date: d.paid_at || relatedWithdrawal?.paid_at || relatedWithdrawal?.created_at,
      title: 'Withdrawal Paid',
      wallet: 'Main Wallet',
      amount: Number(d.amount_paise || 0),
      direction: 'debit',
      status: 'Completed'
    };
  })
].sort((a, b) =>
  new Date(b.date || 0) - new Date(a.date || 0)
);
  
const rankUpgradeCredits = walletTransactions
  .filter(t => t.wallet_type === 'self_upgrade')
  .reduce((sum, t) => sum + Number(t.amount_paise || 0), 0);

const recentActivities = [
  ...orders.map(o => ({
    id: `order-${o.id}`,
    type: 'order',
    title: 'Course Purchase',
    description: `${o.course_name || 'Course'} — ${o.status || 'Status unavailable'}`,
    date: o.created_at,
    amount: o.amount_paise
  })),

 ...referrals.map(r => ({
  id: `referral-${r.referred_user_id}`,
  type: 'referral',
  title: 'New Referral',
  description: r.referred_user_name || 'A new member joined your team'
})), 

 ...(profile?.role === 'admin' || profile?.payment_completed === true ? commissions.map(c => ({
  id: `commission-${c.id}`,
  type: 'commission',
  title: 'Commission Received',
  description: `Commission #${c.sequence_number || '—'} · ${c.payout_destination || 'Wallet'}`,
  date: c.created_at,
  amount: c.commission_paise
})) : []), 

  ...rankUpgrades.map(r => ({
    id: `rank-${r.id}`,
    type: 'rank',
    title: 'Rank Upgrade',
    description: `${r.previous_rank || 'Starter'} → ${r.new_rank}`,
    date: r.verified_at || r.created_at,
    amount: r.amount_paise
  })),

  ...withdrawals.map(w => ({
    id: `withdrawal-${w.id}`,
    type: 'withdrawal',
    title: 'Withdrawal Update',
    description: `Withdrawal ${w.status}`,
    date: w.paid_at || w.reviewed_at || w.created_at,
    amount: w.amount_paise
  }))
].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

async function sendWithdrawalOtp() {
  setBusy(true);
  setMessage('');

  try {
    const amountPaise = Math.round(Number(withdrawAmount) * 100);

    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
      throw new Error('Enter a valid withdrawal amount.');
    }

    if (amountPaise > mainWalletAvailable) {
      throw new Error('Insufficient available Main Wallet balance.');
    }

    if (payoutMethod === 'upi') {
  if (!accountHolderName.trim()) {
    throw new Error('Enter your UPI account holder name.');
  }

  if (!upiId.trim()) {
    throw new Error('Enter your UPI ID.');
  }
} else {
  if (!accountHolder.trim() || !accountNumber.trim() || !ifsc.trim()) {
    throw new Error('Complete all bank details.');
  }
    } 

    const { data, error } = await supabase.functions.invoke(
      'send-withdrawal-otp-'
    );

    if (error) throw error;
    if (data?.error) throw new Error(data.error);

    setWithdrawOtp('');
    setOtpSent(true);
    setMessage('OTP sent to your registered email. Please check your inbox.');
  } catch (error) {
    setMessage(error.message || 'Could not send OTP.');
  } finally {
    setBusy(false);
  }
}

async function submitWithdrawal(e) {
  e.preventDefault();
  setBusy(true);
  setMessage('');

  try {
    if (!otpSent) {
      throw new Error('Please request an email OTP first.');
    }

    if (!/^\d{6}$/.test(withdrawOtp.trim())) {
      throw new Error('Enter the valid 6-digit email OTP.');
    }

    const amountPaise = Math.round(Number(withdrawAmount) * 100);

    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
      throw new Error('Enter a valid withdrawal amount.');
    }

    if (amountPaise > mainWalletAvailable) {
      throw new Error('Insufficient available Main Wallet balance.');
    }

    let details = {};

    if (payoutMethod === 'upi') {
  if (!accountHolderName.trim()) {
    throw new Error('Enter your UPI account holder name.');
  }

  if (!upiId.trim()) {
    throw new Error('Enter your UPI ID.');
  }

  details = {
    account_holder: accountHolderName.trim(),
    upi_id: upiId.trim()
  };
    }
        else {
      if (!accountHolder.trim() || !accountNumber.trim() || !ifsc.trim()) {
        throw new Error('Complete all bank details.');
      }

      details = {
        account_holder: accountHolder.trim(),
        account_number: accountNumber.trim(),
        ifsc: ifsc.trim().toUpperCase()
      };
    }

    const { data, error } = await supabase.rpc('request_withdrawal', {
      p_amount_paise: amountPaise,
      p_payout_method: payoutMethod,
      p_payout_details: details,
      p_otp: withdrawOtp.trim()
    });

    if (error) throw error;

    if (!data) {
      throw new Error('Invalid or expired OTP. Please check your code and try again.');
    }

    setWithdrawAmount('');
    setUpiId('');
    setAccountHolderName('');
    setAccountHolder('');
    setAccountNumber('');
    setIfsc('');
    setWithdrawOtp('');
    setOtpSent(false);
    setMessage('Withdrawal request submitted successfully.');
    await load();
  } catch (error) {
    setMessage(error.message || 'Could not submit withdrawal request.');
  } finally {
    setBusy(false);
  }
}
  
async function reviewWithdrawal(id, decision) {
  setBusy(true);
  setMessage('');

  try {
    const { error } = await supabase.rpc('admin_review_withdrawal', {
      p_request_id: id,
      p_decision: decision,
      p_admin_note: decision === 'rejected'
        ? 'Withdrawal request rejected by admin.'
        : 'Withdrawal request approved.'
    });

    if (error) throw error;

    setMessage(`Withdrawal ${decision} successfully.`);
    await load();
  } catch (error) {
    setMessage(error.message || 'Could not review withdrawal.');
  } finally {
    setBusy(false);
  }
}

async function completeWithdrawal(id) {
  setBusy(true);
  setMessage('');

  try {
    const reference = String(payoutReferences[id] || '').trim();

    if (!reference) {
      throw new Error('Enter the UTR or payout reference.');
    }

    const { error } = await supabase.rpc('admin_complete_withdrawal', {
      p_request_id: id,
      p_payout_reference: reference
    });

    if (error) throw error;

    setPayoutReferences(previous => ({
      ...previous,
      [id]: ''
    }));

    setMessage('Withdrawal marked as paid successfully.');
    await load();
  } catch (error) {
    setMessage(error.message || 'Could not complete payout.');
  } finally {
    setBusy(false);
  }
}

  async function signOut(){await supabase.auth.signOut();setMessage('Signed out.')}
  const totalCommission = commissions.reduce(
  (s, c) => s + Number(c.commission_paise || 0),
  0
) / 100;
  const hasVerifiedPurchase = orders.some(
  o => String(o.status || '').toLowerCase() === 'verified'
);

const rankPriority = {
  Platinum: 1,
  Silver: 2,
  Gold: 3,
  Diamond: 4,
  Crown: 5
};
  
  const achievedRankPriority = {
  platinum: 1,
  silver: 2,
  gold: 3,
  diamond: 4,
  crown: 5
};

const highestAchievedRank = (rankAchievements || []).reduce(
  (highest, item) =>
    Math.max(
      highest,
      achievedRankPriority[String(item.achieved_rank || '').toLowerCase()] || 0
    ),
  0
);

const courseRankPriority = {
  Silver: 2,
  Gold: 3,
  Diamond: 4,
  Crown: 5
};

const isPlatinumOrHigher =
  (rankPriority[profile?.rank] || 0) >= rankPriority.Platinum;

const membershipActive = profile?.payment_completed === true;
const hideBuyButton = membershipActive;

const canRefer =
  profile?.role === 'admin' || membershipActive;

  
async function openCoursePdf(courseKey) {
  setMessage('');

  const pdfWindow = window.open('', '_blank');

  try {
    const { data, error } = await supabase.functions.invoke(
      'download-course-pdf',
      {
        body: { course_key: courseKey },
      }
    );

    if (error) throw error;

    if (!data?.download_url) {
      throw new Error(data?.error || 'Course PDF is not available.');
    }

    if (pdfWindow) {
      pdfWindow.location.href = data.download_url;
    } else {
      window.location.href = data.download_url;
    }
  } catch (e) {
    if (pdfWindow) pdfWindow.close();
    setMessage(e.message || 'Could not open course PDF.');
  }
}

  if(!configured) return <main className="shell"><header><div className="brand">DREAMERS <b>SUCCESS SKILL</b></div><span className="tag">SETUP REQUIRED</span></header><section className="hero"><p className="eyebrow">DIGITAL LEARNING PLATFORM</p><h1>Build skills.<br/><em>Grow with purpose.</em></h1><p>Connect your Supabase project to activate customer accounts, orders and the admin dashboard.</p></section><section className="panel"><h2>Connect Supabase</h2><ol><li>Create a Supabase project.</li><li>Copy <b>.env.example</b> to <b>.env</b>.</li><li>Add your Project URL and anon key.</li><li>Run the SQL setup in <b>supabase/schema.sql</b>.</li></ol><p className="muted">Never put your Supabase service-role key in this frontend.</p></section><footer>DREAMERS SUCCESS SKILL · Starter website</footer></main>;

  if (showSubscriptionPackage && membershipActive) { 
  return (
    <main className="shell">
      <header>
        <div className="brand">DREAMERS <b>SUCCESS SKILL</b></div>

        <button
          className="outline dark"
          onClick={() => setShowSubscriptionPackage(false)}
        >
          Back to Dashboard
        </button>
      </header>

      <section className="hero">
        <p className="eyebrow">YOUR MEMBERSHIP</p>
        <h1>
          Subscription <em>Package</em>
        </h1>
        <p>
          Your 18 learning courses. Unlock more courses as you achieve higher ranks. 
        </p>
      </section>

      

<section className="panel">
  <h2>Included Courses</h2>

  <div className="course-grid">
    <h3 style={{ gridColumn: '1 / -1' }}>
  PLATINUM PACKAGE
</h3>
    {/* EXISTING 5 COURSES */}

    <button className="outline dark" onClick={() => openCoursePdf('ai_learning')}>
      <img src="/course-covers/course-covers/IMG-20261208-WA5309.jpg" alt="AI Learning Mystery" className="course-cover" />
      <b>AI Learning Mystery</b>
      <small>Open Course PDF →</small>
    </button>

    <button className="outline dark" onClick={() => openCoursePdf('youtube_algorithm')}>
      <img src="/course-covers/course-covers/IMG-20261208-WA0708.jpg" alt="YouTube Algorithm" className="course-cover" />
      <b>YouTube Algorithm</b>
      <small>Open Course PDF →</small>
    </button>

    <button className="outline dark" onClick={() => openCoursePdf('facebook_business')}>
      <img src="/course-covers/course-covers/IMG-20261208-WA5107.jpg" alt="Facebook for Business" className="course-cover" />
      <b>Facebook for Business</b>
      <small>Open Course PDF →</small>
    </button>

    <button className="outline dark" onClick={() => openCoursePdf('ai_tools_business')}>
      <img src="/course-covers/course-covers/IMG-20261208-WA5492.jpg" alt="AI TOOLS for Business" className="course-cover" />
      <b>AI TOOLS for Business</b>
      <small>Open Course PDF →</small>
    </button>

    <button className="outline dark" onClick={() => openCoursePdf('referrals_program')}>
      <img src="/course-covers/course-covers/IMG-20261208-WA2473.jpg" alt="Referrals Program" className="course-cover" />
      <b>Referrals Program</b>
      <small>Open Course PDF →</small>
    </button>

    

 

    
<h3 style={{ gridColumn: '1 / -1' }}>
  SILVER PACKAGE
</h3>
    {/* SILVER COURSES */}

    <button
  className="outline dark"
  disabled={highestAchievedRank < courseRankPriority.Silver}
  onClick={() => openCoursePdf('manifesting_money')}
>
  <img
    src="/course-covers/course-covers/IMG-20261212-WA3796.jpg"
    alt="Manifesting Money"
    className="course-cover"
  />
  <b>Manifesting Money Hypnosis Collection</b>
  <small>
    {highestAchievedRank < courseRankPriority.Silver
      ? '🔒 Requires Silver rank'
      : 'Open Course PDF →'}
  </small>
</button>

<button
  className="outline dark"
  disabled={highestAchievedRank < courseRankPriority.Silver}
  onClick={() => openCoursePdf('chatgpt_wrong')}
>
  <img src="/course-covers/course-covers/IMG-20261212-WA9182.jpg" alt="ChatGPT Wrong" className="course-cover" />
  <b>Most People Use ChatGPT Wrong</b>
  <small>{highestAchievedRank < courseRankPriority.Silver ? '🔒 Requires Silver rank' : 'Open Course PDF →'}</small>
</button>

<button
  className="outline dark"
  disabled={highestAchievedRank < courseRankPriority.Silver}
  onClick={() => openCoursePdf('google_adsense')}
>
  <img src="/course-covers/course-covers/IMG-20261212-WA2687.jpg" alt="Google AdSense" className="course-cover" />
  <b>How to Earn Money with Google AdSense</b>
  <small>{highestAchievedRank < courseRankPriority.Silver ? '🔒 Requires Silver rank' : 'Open Course PDF →'}</small>
</button>

    <h3 style={{ gridColumn: '1 / -1' }}>
  GOLD PACKAGE
</h3>
{/* GOLD COURSES */}

<button
  className="outline dark"
  disabled={highestAchievedRank < courseRankPriority.Gold}
  onClick={() => openCoursePdf('whatsapp_mastery')}
>
  <img src="/course-covers/course-covers/IMG-20261212-WA6268.jpg" alt="WhatsApp Mastery" className="course-cover" />
  <b>WhatsApp Mastery</b>
  <small>{highestAchievedRank < courseRankPriority.Gold ? '🔒 Requires Gold rank' : 'Open Course PDF →'}</small>
</button>

<button
  className="outline dark"
  disabled={highestAchievedRank < courseRankPriority.Gold}
  onClick={() => openCoursePdf('instagram_business')}
>
  <img src="/course-covers/course-covers/IMG-20261212-WA1094.jpg" alt="Instagram Business" className="course-cover" />
  <b>Expand Your Business with Instagram</b>
  <small>{highestAchievedRank < courseRankPriority.Gold ? '🔒 Requires Gold rank' : 'Open Course PDF →'}</small>
</button>

<button
  className="outline dark"
  disabled={highestAchievedRank < courseRankPriority.Gold}
  onClick={() => openCoursePdf('chatgpt_everyday')}
>
  <img src="/course-covers/course-covers/IMG-20261212-WA3304.jpg" alt="ChatGPT Everyday Life" className="course-cover" />
  <b>ChatGPT for Everyday Life</b>
  <small>{highestAchievedRank < courseRankPriority.Gold ? '🔒 Requires Gold rank' : 'Open Course PDF →'}</small>
</button>

    <h3 style={{ gridColumn: '1 / -1' }}>
  DIAMOND PACKAGE
</h3>
{/* DIAMOND COURSES */}

<button
  className="outline dark"
  disabled={highestAchievedRank < courseRankPriority.Diamond}
  onClick={() => openCoursePdf('dropshipping_india')}
>
  <img src="/course-covers/course-covers/IMG-20261212-WA5804.jpg" alt="Dropshipping" className="course-cover" />
  <b>Dropshipping for Aspiring Indians</b>
  <small>{highestAchievedRank < courseRankPriority.Diamond ? '🔒 Requires Diamond rank' : 'Open Course PDF →'}</small>
</button>

<button
  className="outline dark"
  disabled={highestAchievedRank < courseRankPriority.Diamond}
  onClick={() => openCoursePdf('chatgpt_explained')}
>
  <img src="/course-covers/course-covers/IMG-20261212-WA5794.jpg" alt="ChatGPT Explained" className="course-cover" />
  <b>ChatGPT Explained</b>
  <small>{highestAchievedRank < courseRankPriority.Diamond ? '🔒 Requires Diamond rank' : 'Open Course PDF →'}</small>
</button>

<button
  className="outline dark"
  disabled={highestAchievedRank < courseRankPriority.Diamond}
  onClick={() => openCoursePdf('chatgpt_prompts')}
>
  <img src="/course-covers/course-covers/IMG-20261212-WA6794.jpg" alt="100 ChatGPT Prompts" className="course-cover" />
  <b>The Ultimate 100 ChatGPT Prompts</b>
  <small>{highestAchievedRank < courseRankPriority.Diamond ? '🔒 Requires Diamond rank' : 'Open Course PDF →'}</small>
</button>

    <h3 style={{ gridColumn: '1 / -1' }}>
  CROWN PACKAGE
</h3>
{/* CROWN COURSES */}

<button
  className="outline dark"
  disabled={highestAchievedRank < courseRankPriority.Crown}
  onClick={() => openCoursePdf('make_money_online')}
>
  <img src="/course-covers/course-covers/IMG-20261212-WA6523.jpg" alt="Make Money Online" className="course-cover" />
  <b>Make Money Online in 7 Days</b>
  <small>{highestAchievedRank < courseRankPriority.Crown ? '🔒 Requires Crown rank' : 'Open Course PDF →'}</small>
</button>

<button
  className="outline dark"
  disabled={highestAchievedRank < courseRankPriority.Crown}
  onClick={() => openCoursePdf('start_business')}
>
  <img src="/course-covers/course-covers/IMG-20261212-WA5563.jpg" alt="Start a Business" className="course-cover" />
  <b>I Want to Start a Business but I Don't Know</b>
  <small>{highestAchievedRank < courseRankPriority.Crown ? '🔒 Requires Crown rank' : 'Open Course PDF →'}</small>
</button>

<button
  className="outline dark"
  disabled={highestAchievedRank < courseRankPriority.Crown}
  onClick={() => openCoursePdf('forex_trading')}
>
  <img src="/course-covers/course-covers/IMG-20261212-WA1088.jpg" alt="Forex Trading" className="course-cover" />
  <b>The Entry and Exit Edge in Forex Trading</b>
  <small>{highestAchievedRank < courseRankPriority.Crown ? '🔒 Requires Crown rank' : 'Open Course PDF →'}</small>
</button>

<button
  className="outline dark"
  disabled={highestAchievedRank < courseRankPriority.Crown}
  onClick={() => openCoursePdf('day_trading')}
>
  <img src="/course-covers/course-covers/IMG-20261212-WA9027.jpg" alt="Day Trading Secrets" className="course-cover" />
  <b>Day Trading Secrets</b>
  <small>{highestAchievedRank < courseRankPriority.Crown ? '🔒 Requires Crown rank' : 'Open Course PDF →'}</small>
</button>

</div>
</section>

<footer>DREAMERS SUCCESS SKILL · Subscription Package</footer> 
    </main>
  );
}

  return <main className="shell">
    <header>
  <div className="brand">DREAMERS <b>SUCCESS SKILL</b></div>
  {session ? (
    <button className="primary" onClick={signOut}>Sign out</button>
  ) : (
    <span className="tag">EBOOK PLATFORM</span>
  )}
</header>
    {session && (
  
<nav className="dashboard-nav" aria-label="Dashboard navigation">
  <a href="#overview">
    <span className="nav-icon" aria-hidden="true">⌂</span>
    Overview
  </a>

  <a href="#wallets">
    <span className="nav-icon" aria-hidden="true">₹</span>
    My Wallets
  </a>

  <a href="#referrals">
    <span className="nav-icon" aria-hidden="true">♧</span>
    My Team
  </a>

  <a href="#ranks">
    <span className="nav-icon" aria-hidden="true">★</span>
    Rank Progress
  </a>

  <a href="#orders">
    <span className="nav-icon" aria-hidden="true">▤</span>
    My Orders
  </a>

  <a href="#commissions">
    <span className="nav-icon" aria-hidden="true">↗</span>
    Commissions
  </a>
</nav>

)}
    <section className="hero"><p className="eyebrow">LEARN · APPLY · PROGRESS</p><h1>Your next chapter<br/><em>starts here.</em></h1><p>One digital eBook. A clear path to learning and measurable sales performance.</p></section>
    {message && <div className="notice" role="status">{message}</div>}
    {signupSuccess && (
  <div style={{
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.85)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99999,
    padding: '20px'
  }}>
    <div style={{
      background: '#171717',
      border: '2px solid #d4af37',
      borderRadius: '18px',
      padding: '30px 22px',
      textAlign: 'center',
      width: '100%',
      maxWidth: '420px',
      color: '#ffffff'
    }}>
      <div style={{fontSize: '58px', color: '#22c55e'}}>✓</div>
      <h2 style={{color: '#d4af37', margin: '10px 0'}}>
        ACCOUNT CREATED SUCCESSFULLY!
      </h2>
      <p style={{lineHeight: '1.6'}}>
        Your account has been created. Please check your email and confirm
        your email address if confirmation is required.
      </p>
      <button
        type="button"
        onClick={() => {
          setSignupSuccess(false);
          setMessage('');
          setMode('login');
        }}
        style={{
          width: '100%',
          padding: '14px',
          marginTop: '15px',
          background: '#d4af37',
          color: '#111111',
          border: 'none',
          borderRadius: '10px',
          fontWeight: 'bold',
          fontSize: '16px',
          cursor: 'pointer'
        }}
      >
        Continue to Login
      </button>
    </div>
  </div>
)}
    {(!session || recoveryReady) ? <section className="auth panel"> 
      {recoveryReady ? (
        <div>
          <h2>Create New Password</h2>
          <form onSubmit={updatePassword}>
            <label>
              New password
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
              />
            </label>
            <button className="primary" disabled={busy}>
              {busy ? 'Please wait…' : 'Update Password'}
            </button>
          </form>
        </div>
      ) : resetMode ? (
        <div>
          <h2>Reset Your Password</h2>
          <p className="muted">
            Enter your registered email address to receive a password reset link.
          </p>
          <form onSubmit={sendPasswordReset}>
            <label>
              Email address
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Enter your registered email"
                autoComplete="email"
              />
            </label>
            <button className="primary" disabled={busy}>
              {busy ? 'Please wait…' : 'Send Reset Link'}
            </button>
          </form>
          <button
            type="button"
            className="outline dark"
            onClick={() => {
              setResetMode(false);
              setMessage('');
            }}
          >
            Back to Login
          </button>
        </div>
      ) : (
        <>
          <div className="tabs">
            <button
              type="button"
              className={mode === 'login' ? 'tab active' : 'tab'}
              onClick={() => setMode('login')}
            >
              Login
            </button>
            <button
              type="button"
              className={mode === 'signup' ? 'tab active' : 'tab'}
              onClick={() => setMode('signup')}
            >
              Create account
            </button>
          </div>

          <h2>{mode === 'login' ? 'Welcome back' : 'Join DREAMERS SUCCESS SKILL'}</h2>

          <form onSubmit={authSubmit}>
            {mode === 'signup' && (
              <label>
                Full name
                <input
                  required
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  autoComplete="name"
                />
              </label>
            )}

            <label>
              Email address
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                minLength={8}
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </label>

            {mode === 'signup' && (
              <label>
                Referral code (required)
                <input
                  required
                  readOnly={Boolean(new URLSearchParams(location.search).get('ref'))}
                  value={referral}
                  onChange={e => setReferral(e.target.value)}
                  placeholder="Enter referral code"
                />
              </label>
            )}

            <button className="primary" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Create account'}
            </button>

            {mode === 'login' && (
              <button
                type="button"
                className="outline dark"
                onClick={() => {
                  setResetMode(true);
                  setMessage('');
                }}
              >
                Forgot Password?
              </button>
            )}
          </form>

          <p className="muted tiny">
            Use a valid email. Your account may require email confirmation depending on Supabase settings.
          </p>
        </>
      )}
    </section> : <>
<section className="welcome profile-welcome" id="overview">
  <div className="profile-welcome-main">
    <div className="profile-avatar-area">
      {profile?.avatar_url ? (
        <img
          src={profile.avatar_url}
          alt="Profile"
          className="profile-avatar"
        />
      ) : (
        <div className="profile-avatar profile-avatar-placeholder">
          {(profile?.full_name || session.user.email || 'U')
            .charAt(0).toUpperCase()}
        </div>
      )}

      <label className="avatar-upload-button">
        {avatarBusy
          ? 'Please wait…'
          : profile?.avatar_url
            ? 'Change photo'
            : 'Upload photo'}

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={avatarBusy}
          onChange={e => {
            const file = e.target.files?.[0];
            if (file) uploadAvatar(file);
            e.target.value = '';
          }}
        />
      </label>

      {profile?.avatar_url && (
        <button
          type="button"
          className="avatar-remove-button"
          disabled={avatarBusy}
          onClick={removeAvatar}
        >
          Remove
        </button>
      )}
    </div>

    <div className="profile-welcome-text">
      <p className="eyebrow">MEMBER DASHBOARD</p>
      <h2>Hello, {profile?.full_name || session.user.email}</h2>

      <p className="muted">
  Welcome to your DREAMERS SUCCESS SKILL dashboard.
</p>

{membershipActive ? (
  <p className="membership-status active">
    ✓ Membership Active
  </p>
) : (
  <p className="membership-status inactive">
    Membership Not Activated — Purchase ₹600 membership
    and wait for payment verification.
  </p>
)} 

            {canRefer ? (
        <>
          <p className="muted">
            Referral code: <b>{profile?.referral_code || 'Preparing…'}</b>
          </p>

          {profile?.referral_code && (
            <div>
              <p className="muted">Your personal referral link:</p>
              <a
                href={`${window.location.origin}/?ref=${encodeURIComponent(profile.referral_code)}`}
                target="_blank"
                rel="noreferrer"
              >
                {window.location.origin}/?ref={profile.referral_code}
              </a>
              <button
                className="primary"
                onClick={() => navigator.clipboard.writeText(
                  `${window.location.origin}/?ref=${encodeURIComponent(profile.referral_code)}`
                ).then(() => setMessage('Referral link copied!'))
                 .catch(() => setMessage('Unable to copy. Please copy the link manually.'))}
              >
                Copy referral link
              </button>
            </div>
          )}
        </>
      ) : (
        <p className="muted">
          Referral access is locked. Activate your ₹600 membership first.
        </p>
      )} 
    </div>
  </div>

  <span className="rank">
    {profile?.rank || 'Not Activated'}
  </span>
</section>
      
      <section className="panel profile-details" id="profile-details"> 
  <p className="eyebrow">ACCOUNT INFORMATION</p>
  <h2>My Profile Details</h2>

  <div className="profile-details-grid">
    <div className="profile-detail-item">
      <small>Full Name</small>
      <strong>{profile?.full_name || 'Not available'}</strong>
    </div>

    <div className="profile-detail-item">
      <small>Email Address</small>
      <strong>{profile?.email || session.user.email}</strong>
    </div>

    <div className="profile-detail-item">
  <small>Referral Code</small>
  <strong>
    {canRefer
      ? (profile?.referral_code || 'Preparing…')
      : 'Locked — Activate membership'}
  </strong>
</div>

    <div className="profile-detail-item">
      <small>Current Rank</small>
      <strong>{profile?.rank || 'Not Activated'}</strong>
    </div>

    <div className="profile-detail-item">
      <small>Account Created</small>
      <strong>
        {profile?.created_at
          ? new Date(profile.created_at).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            })
          : 'Not available'}
      </strong>
    </div>
  </div>
</section>
        <div className="stats">
  <article className="stat">
  <small>Verified commissions</small>
  <strong>{canRefer ? money(totalCommission) : 'Locked'}</strong>
</article> 
  <article className="stat">
    <small>My orders</small>
    <strong>{orders.length}</strong>
  </article>
  <article className="stat">
    <small>Current rank</small>
    <strong className="ranktext">{profile?.rank || 'Not Activated'}</strong>
  </article>
        </div>
      
      <section className="panel wallet-panel" 
  id="wallets">
  <p className="eyebrow">MY WALLETS</p>
  <h2>Wallet balances</h2>

  <div className="wallet-grid">
    <article className="wallet-card main-wallet">
      <div className="wallet-card-top">
        <span className="wallet-icon">₹</span>
        <span className="wallet-tag">WITHDRAWABLE</span>
      </div>

      <small>Main Wallet</small>
      <strong>{money(mainWalletAvailable / 100)}</strong>

      <p>Available balance for eligible withdrawals.</p>
    </article>

    <article className="wallet-card rank-wallet">
      <div className="wallet-card-top">
        <span className="wallet-icon">★</span>
        <span className="wallet-tag">RANK CREDIT</span>
      </div>

      <small>Rank Upgrade Credit</small>
      <strong>{money(rankUpgradeCredits / 100)}</strong>

      <p>Used toward your next eligible rank upgrade. Not withdrawable.</p>
    </article>
  </div>

  <p className="tiny muted wallet-note">
    Pending and approved withdrawals are reserved from your Main Wallet.
    Rank Upgrade Credit is separate and cannot be withdrawn.
  </p>
</section>
      <section className="panel" id="transactions">
  <p className="eyebrow">WALLET ACTIVITY</p>
  <h2>Transaction History</h2>
  <p className="tiny muted">
    Review credits added to your wallets and completed withdrawals.
  </p>

  <div className="tablewrap transaction-history-scroll">
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Transaction</th>
          <th>Wallet</th>
          <th>Amount</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {transactionHistory.length ? transactionHistory.map(t => (
          <tr key={t.id}>
            <td>
              {t.date
                ? new Date(t.date).toLocaleDateString('en-IN')
                : '—'}
            </td>
            <td>{t.title}</td>
            <td>{t.wallet}</td>
            <td>
              {t.direction === 'credit' ? '+' : '-'}
              {money(t.amount / 100)}
            </td>
            <td>{t.status}</td>
          </tr>
        )) : (
          <tr>
            <td colSpan="5" className="muted">
              No transactions recorded yet.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
</section>
      
<section className="panel">
  <div className="sectionhead">
    <div>
      <p className="eyebrow">DIGITAL PRODUCT</p>
      <h2>SUCCESS SKILL eBook</h2>
    </div>
    <span className="price">₹600</span>
  </div>

  <p className="muted">
    Learn, apply and grow with the DREAMERS SUCCESS SKILL digital learning program.
  </p>

  <div className="actions">
   
{!hideBuyButton ? (
  <>
    <label>
      Mobile number for payment
      <input
        type="tel"
        value={cashfreePhone}
        onChange={e => setCashfreePhone(e.target.value)}
        placeholder="Enter 10-digit mobile number"
        maxLength={10}
      />
    </label>

    


<button
  className="primary"
  onClick={placeCashfreeOrder}
  disabled={busy}
>
  Get Subscription · ₹600 (Live)
</button>

  </>
  ) : (
    <div className="notice">
      {isPlatinumOrHigher
        ? '✓ eBook purchased. Your membership is activated.'
        : 'Payment verified. Your rank activation is being processed.'}
    </div>
  )}

  

{membershipActive && (
  <button
    className="primary"
    onClick={() => setShowSubscriptionPackage(true)}
    disabled={busy}
  >
    Subscription Package
  </button>
)}
</div>
</section>

 

<section className="panel" id="ranks">
  <p className="eyebrow">RANK ACHIEVEMENT</p>
  <h2>Rank pathway</h2>

  <div className="rankpath">
    {ranks.map((r, i) => {
      const required = [600, 900, 1800, 3600, 7500][i] * 100;

      const currentRankIndex = ranks.findIndex(
        item =>
          item.toLowerCase() ===
          String(profile?.rank || '').toLowerCase()
      );

      const completed = currentRankIndex >= i;
      const nextRank = i === currentRankIndex + 1;

      const progress = completed
        ? required
        : nextRank
          ? Math.min(rankUpgradeCredits, required)
          : 0;

      const percentage = Math.min(
        100,
        Math.round((progress / required) * 100)
      );

      return (
        <div
          className={'rankstep ' + (r === profile?.rank ? 'current' : '')}
          key={r}
        >
          <span>{String(i + 1).padStart(2, '0')}</span>
          <b>{r}</b>

          <small>
            {money(progress / 100)} / {money(required / 100)}
          </small>

          <div
            className="rank-progress-track"
            role="progressbar"
            aria-label={`${r} rank progress`}
            aria-valuenow={percentage}
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div
              className="rank-progress-fill"
              style={{ width: `${percentage}%` }}
            />
          </div>

          <small className="rank-progress-label">
            {completed ? 'Completed' : `${percentage}% completed`}
          </small>
        </div>
      );
    })}
  </div>

  <p className="tiny muted">
    Rank progress uses Rank Upgrade Credit only.
    Main Wallet is excluded. Rank advancement requires approved,
    documented genuine retail-sales criteria and administrator verification.
  </p>
</section>

{canRefer ? (
  <section className="panel" id="referrals">
    <p className="eyebrow">MY NETWORK</p>
    <h2>My Referral Team</h2>

    <div className="stats referral-analytics">
      <article className="stat">
        <small>Total Referrals</small>
        <strong>{referrals.length}</strong>
      </article>

      <article className="stat">
        <small>Completed Payments</small>
        <strong>
          {referrals.filter(r => r.payment_completed).length}
        </strong>
      </article>

      <article className="stat">
        <small>Pending Payments</small>
        <strong>
          {referrals.filter(r => !r.payment_completed).length}
        </strong>
      </article>

      <article className="stat">
        <small>Completion Rate</small>
        <strong>
          {referrals.length
            ? Math.round(
                referrals.filter(r => r.payment_completed).length /
                referrals.length * 100
              )
            : 0}%
        </strong>
      </article>
    </div>

    {ranks.map(rank => {
      const members = referrals.filter(
        r => String(r.referred_user_rank || '').toLowerCase()
          === rank.toLowerCase()
      );

      return (
        <details key={rank} className="referral-group">
          <summary>
            <b>{rank}</b>
            <span>{members.length} customers</span>
          </summary>

          {members.length ? (
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Payment</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map(member => (
                    <tr key={member.referred_user_id}>
                      <td>{member.referred_user_name || 'Member'}</td>
                      <td>
                        {member.payment_completed ? 'Completed' : 'Pending'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted tiny">No customers in this rank yet.</p>
          )}
        </details>
      );
    })}
  </section>
) : (
  <section className="panel" id="referrals">
    <p className="eyebrow">MY NETWORK</p>
    <h2>Referral access locked</h2>
    <p className="muted">
      Purchase the ₹600 membership and wait for payment
      verification to unlock your referral team.
    </p>
  </section>
)}

      <section className="panel">
  <p className="eyebrow">PAYOUT</p>
  <h2>Request withdrawal</h2>

  <form onSubmit={submitWithdrawal}>
    <label>
      Amount (₹)
      <input
        type="number"
        min="1"
        step="0.01"
        required
        value={withdrawAmount}
        onChange={e => setWithdrawAmount(e.target.value)}
        placeholder="Enter amount"
      />
    </label>

    <label>
      Payout method
      <select
        value={payoutMethod}
        onChange={e => setPayoutMethod(e.target.value)}
      >
        <option value="upi">UPI</option>
        <option value="bank">Bank transfer</option>
      </select>
    </label>

    {payoutMethod === 'upi' ? (
  <>
    <label>
      Account Holder Name
      <input
        required
        value={accountHolderName}
        onChange={e => setAccountHolderName(e.target.value)}
        placeholder="Enter account holder name"
      />
    </label>

    <label>
      UPI ID 
        <input
          required
          value={upiId}
          onChange={e => setUpiId(e.target.value)}
          placeholder="example@upi"
        />
          </label>
    </>
    ) : (
      <> 
        <label>
          Account holder name
          <input
            required
            value={accountHolder}
            onChange={e => setAccountHolder(e.target.value)}
          />
        </label>

        <label>
          Account number
          <input
            required
            value={accountNumber}
            onChange={e => setAccountNumber(e.target.value)}
          />
        </label>

        <label>
          IFSC code
          <input
            required
            value={ifsc}
            onChange={e => setIfsc(e.target.value)}
            placeholder="Example: SBIN0001234"
          />
        </label>
      </>
    )}

<button
  className="primary"
  type="button"
  disabled={busy}
  onClick={sendWithdrawalOtp}
>
  {busy ? 'Please wait…' : otpSent ? 'Resend email OTP' : 'Send email OTP'}
</button>

{otpSent && (
  <label>
    Enter email OTP
    <input
      type="text"
      inputMode="numeric"
      maxLength={6}
      value={withdrawOtp}
      onChange={e => setWithdrawOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
      placeholder="Enter 6-digit OTP"
      required
    />
  </label>
)}

    <button
      className="primary"
      type="submit"
      disabled={busy || mainWalletAvailable <= 0}
    >
      {busy ? 'Please wait…' : 'Submit withdrawal request'}
    </button>
  </form>
</section>
      <section className="panel">
  <h2>My withdrawal history</h2>

  <div className="tablewrap withdrawal-history-scroll"> 
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Amount</th>
          <th>Method</th>
          <th>Status</th>
          <th>Admin note</th>
        </tr>
      </thead>
      <tbody>
        {withdrawals.length ? withdrawals.map(w => (
          <tr key={w.id}>
            <td>{new Date(w.created_at).toLocaleDateString('en-IN')}</td>
            <td>{money(Number(w.amount_paise) / 100)}</td>
            <td>{w.payout_method.toUpperCase()}</td>
            <td>{w.status.toUpperCase()}</td>
            <td>{w.admin_note || '—'}</td>
          </tr>
        )) : (
          <tr>
            <td colSpan="5" className="muted">No withdrawal requests yet.</td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
</section>

      <section className="panel"
        id="orders"><h2>My orders</h2><div className="tablewrap"><table><thead><tr><th>Date</th><th>Amount</th><th>Status</th><th>Retail verified</th></tr></thead><tbody>{orders.length?orders.map(o=><tr key={o.id}><td>{new Date(o.created_at).toLocaleDateString('en-IN')}</td><td>{money(Number(o.amount_paise || 0) / 100)}</td><td><span className={'status '+o.status}>{o.status}</span></td><td>
  {o.retail_status === 'verified'
    ? 'Yes'
    : o.retail_status === 'rejected'
      ? 'Rejected'
      : 'Pending'}
</td></tr>):<tr><td colSpan="4" className="muted">No orders yet.</td></tr>}</tbody></table></div></section>
      
{canRefer ? (
  <section className="panel" id="commissions">
    <h2>Commission history</h2>
    <p className="tiny muted">
      Commissions are calculated only on administrator-verified
      qualifying retail sales under a legally reviewed plan.
    </p>

    <div className="tablewrap commission-scroll">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Amount</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {commissions.length ? commissions.map(c => (
            <tr key={c.id}>
              <td>{new Date(c.created_at).toLocaleDateString('en-IN')}</td>
              <td>{money(Number(c.commission_paise || 0) / 100)}</td>
              <td>{c.payout_destination}</td>
            </tr>
          )) : (
            <tr>
              <td colSpan="3" className="muted">
                No commissions recorded.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </section>
) : (
  <section className="panel" id="commissions">
    <h2>Commission history locked</h2>
    <p className="muted">
      Activate your ₹600 membership and wait for payment
      verification to unlock commission history.
    </p>
  </section>
)}

    <section className="panel" id="support">
  <p className="eyebrow">CUSTOMER SUPPORT</p>
  <h2>Help & Support Center</h2>
  <p className="muted">
    Submit your complaint and track replies from our support team.
  </p>

  <form onSubmit={submitSupportTicket}>
    <label>Issue Category</label>
    <select
      value={ticketCategory}
      onChange={e => setTicketCategory(e.target.value)}
      required
    >
      <option>Membership and payments</option>
      <option>eBook downloads</option>
      <option>Referral commissions</option>
      <option>Wallet and withdrawals</option>
      <option>Rank upgrades</option>
      <option>Others</option>
    </select>

    <label>Complaint Subject</label>
    <input
      type="text"
      value={ticketSubject}
      onChange={e => setTicketSubject(e.target.value)}
      placeholder="Enter your complaint subject"
      minLength={3}
      maxLength={120}
      required
    />

    <label>Describe Your Complaint</label>
    <textarea
      value={ticketComplaint}
      onChange={e => setTicketComplaint(e.target.value)}
      placeholder="Explain your issue in detail..."
      minLength={10}
      maxLength={5000}
      rows={5}
      required
    />

    <button className="primary" type="submit" disabled={ticketBusy}>
      {ticketBusy ? 'Submitting...' : 'Submit Complaint'}
    </button>
  </form>
</section>
      <section className="panel">
  <p className="eyebrow">TICKET TRACKING</p>
  <h2>My Complaints</h2>
  <p className="muted">
    Check your complaint status and view replies from our support team.
  </p>

        {mySupportTickets.length === 0 ? (
    <p className="muted">You have not submitted any complaints yet.</p>
  ) : (
    <div className="activity-list">
      {mySupportTickets.map(ticket => (
        <article className="activity-item" key={ticket.id}>
          <div className="activity-content">
            <strong>Ticket #{ticket.ticket_number}</strong>
            <p>{ticket.subject}</p>
            <small>
              {ticket.category} · {ticket.status} ·
              {' '}{new Date(ticket.created_at).toLocaleDateString('en-IN')}
            </small>
          </div>

          <button
            type="button"
            className="mini outline"
            onClick={() => loadTicketReplies(ticket)}
          >
            View Conversation
          </button>
        </article>
      ))}
    </div>
  )}

  {selectedTicket && (
    <div className="panel">
      <h3>Ticket #{selectedTicket.ticket_number}</h3>
      <p><strong>Subject:</strong> {selectedTicket.subject}</p>
      <p><strong>Status:</strong> {selectedTicket.status}</p>

      <div className="activity-item">
        <div className="activity-content">
          <strong>Original Complaint</strong>
          <p>{selectedTicket.complaint}</p>
        </div>
      </div>

      <h3>Conversation</h3>

      {ticketReplies.length === 0 ? (
        <p className="muted">No replies yet. Our support team will respond here.</p>
      ) : (
        <div className="activity-list">
          {ticketReplies.map(reply => (
            <article className="activity-item" key={reply.id}>
              <div className="activity-content">
                <strong>
                  {reply.sender_id === selectedTicket.member_id
                    ? (profile?.role === 'admin' ? 'Customer' : 'You')
                    : (profile?.role === 'admin' ? 'Admin' : 'Support Team')}
                </strong>
                <p>{reply.message}</p>
                <small>
                  {new Date(reply.created_at).toLocaleString('en-IN')}
                </small>
              </div>
            </article>
          ))}
        </div>
      )}

      <form onSubmit={sendTicketReply}>
        <label>Write a Reply</label>
        <textarea
          value={ticketReply}
          onChange={e => setTicketReply(e.target.value)}
          placeholder="Write your message..."
          rows={3}
          maxLength={5000}
          required
        />

        <button className="primary" type="submit" disabled={ticketBusy}>
          {ticketBusy ? 'Sending...' : 'Send Reply'}
        </button>
      </form>

      <button
        type="button"
        className="outline"
        onClick={() => {
          setSelectedTicket(null);
          setTicketReplies([]);
        }}
      >
        Close Conversation
      </button>
    </div>
  )}
</section>
      <section className="panel recent-activity" id="activity">
  <p className="eyebrow">YOUR DASHBOARD UPDATES</p>
  <h2>Recent Activity & Notifications</h2>
  <p className="muted">Your latest account activities.</p>

  {recentActivities.length === 0 ? (
    <p className="muted">No recent activity yet.</p>
  ) : (
    <div className="activity-list">
      {recentActivities.slice(0, 10).map(activity => (
        <article className="activity-item" key={activity.id}>
          <div className="activity-icon">
            {activity.type === 'order' ? '▤' :
             activity.type === 'referral' ? '♧' :
             activity.type === 'commission' ? '₹' :
             activity.type === 'rank' ? '★' : '↗'}
          </div>

          <div className="activity-content">
            <strong>{activity.title}</strong>
            <p>{activity.description}</p>
            <small>
              {activity.date
                ? new Date(activity.date).toLocaleString('en-IN')
                : 'Date unavailable'}
            </small>
          </div>

          {activity.amount != null && (
            <strong className="activity-amount">
              ₹{(Number(activity.amount) / 100).toFixed(2)}
            </strong>
          )}
        </article>
      ))}
    </div>
  )}
</section>

 
      {profile?.role==='admin'&&<><section className="panel admin"><p className="eyebrow">ADMIN CONTROL</p> 
  <h2>Withdrawal management</h2>

  <div className="tablewrap admin-withdrawal-scroll"> 
    <table>
      <thead>
        <tr>
          <th>Member</th>
          <th>Amount</th>
          <th>Method / Details</th>
          <th>Status</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        {adminWithdrawals.length ? adminWithdrawals.map(w => (
          <tr key={w.id}>
            <td>{w.member_id.slice(0, 8)}</td>
            <td>{money(Number(w.amount_paise) / 100)}</td>
            <td>
              {w.payout_method === 'upi' ? (
  <div>
    <div>Name: {w.payout_details?.account_holder || 'Not provided'}</div>
    <div>UPI: {w.payout_details?.upi_id}</div>
  </div> 
              ) : (
                <div>
                  <div>{w.payout_details?.account_holder}</div>
                  <div>Account: {w.payout_details?.account_number}</div>
                  <div>IFSC: {w.payout_details?.ifsc}</div>
                </div>
              )}
            </td><td>{w.status.toUpperCase()}</td>
            <td>
              {w.status === 'pending' && (
                <div className="actions">
                  <button
                    className="mini"
                    disabled={busy}
                    onClick={() => reviewWithdrawal(w.id, 'approved')}
                  >
                    Approve
                  </button>
                  <button
                    className="mini danger"
                    disabled={busy}
                    onClick={() => reviewWithdrawal(w.id, 'rejected')}
                  >
                    Reject
                  </button>
                </div>
              )}

              {w.status === 'approved' && (
                <div>
                  <input
                    placeholder="Enter UTR / reference"
                    value={payoutReferences[w.id] || ''}
                    onChange={e => setPayoutReferences(previous => ({
                      ...previous,
                      [w.id]: e.target.value
                    }))}
                  />
                  <button
                    className="mini"
                    disabled={busy}
                    onClick={() => completeWithdrawal(w.id)}
                  >
                    Mark as paid
                  </button>
                </div>
              )}

              {w.status === 'paid' && (
                <span>Payment completed</span>
              )}

              {w.status === 'rejected' && (
                <span>Request rejected</span>
              )}
            </td>
          </tr>
        )) : (
          <tr>
            <td colSpan="5" className="muted">
              No withdrawal requests.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
      </section><section className="panel admin"><p className="eyebrow">ADMIN CONTROL</p><h2>Order verification</h2><p className="tiny muted">Check payment proof and confirm that each order is a genuine retail sale before approving it.</p><div className="tablewrap admin-order-scroll"><table><thead><tr><th>Order</th><th>Amount</th><th>Payment Status</th><th>Retail Status</th><th>Action</th></tr></thead><tbody>{adminOrders.length ? adminOrders.map(o => (
  <tr key={o.id}>
    <td>{o.customer_id?.slice(0, 8) || 'Unknown'}</td>
    <td>{money(Number(o.amount_paise || 0) / 100)}</td>
    <td>{o.status}</td>
<td>{o.retail_status || 'pending'}</td> 
    <td>
      <div className="actions">
  <button
    className="mini"
    disabled={busy || o.status !== 'verified' || o.retail_status !== 'pending'}
    onClick={() => updateOrder(o.id, 'verified')}
  >
    Verify retail sale
  </button>

  <button
    className="mini danger"
    disabled={busy || o.status !== 'verified' || o.retail_status !== 'pending'}
    onClick={() => updateOrder(o.id, 'rejected')}
  >
    Reject
  </button>
</div>
</td>
</tr>
)) : (
  <tr>
        <td colSpan="5" className="muted">No orders.</td>
  </tr>
)}
      </tbody></table></div></section>

<section className="panel admin">
  <p className="eyebrow">ADMIN CONTROL</p>
  <h2>Customer Support & Complaints</h2>
  <p className="muted">
    Review customer complaints, respond to tickets and manage their status.
  </p>
  <div className="filter-row">
  <div>
    <label>Filter by Status</label>
    <select
      value={adminTicketStatusFilter}
      onChange={e => setAdminTicketStatusFilter(e.target.value)}
    >
      <option value="All">All Statuses</option>
      <option value="Submitted">Submitted</option>
      <option value="In Review">In Review</option>
      <option value="Replied">Replied</option>
      <option value="Resolved">Resolved</option>
    </select>
  </div>

  <div>
    <label>Filter by Category</label>
    <select
      value={adminTicketCategoryFilter}
      onChange={e => setAdminTicketCategoryFilter(e.target.value)}
    >
      <option value="All">All Categories</option>
      <option value="Membership and payments">Membership and payments</option>
      <option value="eBook downloads">eBook downloads</option>
      <option value="Referral commissions">Referral commissions</option>
      <option value="Wallet and withdrawals">Wallet and withdrawals</option>
      <option value="Rank upgrades">Rank upgrades</option>
      <option value="Others">Others</option>
    </select>
  </div>
</div>

  {filteredAdminTickets.length === 0 ? (
    <p className="muted">No customer complaints yet.</p>
  ) : (
    <div className="activity-list">
      {filteredAdminTickets.map(ticket => ( 
        <article className="activity-item" key={ticket.id}>
          <div className="activity-content">
            <strong>Ticket #{ticket.ticket_number}</strong>
            <p>{ticket.subject}</p>
            <small>
              Customer ID: {ticket.member_id.slice(0, 8)}
            </small>
            <small>Category: {ticket.category}</small>
          </div>

          <div className="activity-content">
            <label>Complaint Status</label>
            <select
              value={ticket.status}
              onChange={e => updateTicketStatus(ticket.id, e.target.value)}
            >
              <option value="Submitted">Submitted</option>
              <option value="In Review">In Review</option>
              <option value="Replied">Replied</option>
              <option value="Resolved">Resolved</option>
            </select>

            <button
              type="button"
              className="mini outline"
              onClick={() => loadTicketReplies(ticket)}
            >
              Open Complaint
            </button>
          </div>
        </article>
      ))}
    </div>
  )}
</section>
</>}
    </>}
    <section className="legal"><b>Important:</b> DREAMERS SUCCESS SKILL must sell a genuine eBook at a fair, disclosed price. Referral rewards, if offered, must be tied to verified retail sales and a compensation plan reviewed for compliance with Indian law. No payment is made merely for recruitment, joining, or upgrading a rank.</section>
  <div>Owned and operated by CHEMA PRASAD NAIK</div>
    <footer>© {new Date().getFullYear()} DREAMERS SUCCESS SKILL · Built for learning and genuine product sales</footer>
  </main>;
}

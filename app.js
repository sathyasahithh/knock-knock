// ==========================================================================
// KNOCK KNOCK - REACT LOGISTICS ENGINE (CDN-COMPATIBLE BABEL SCRIPT)
// Fully-featured React application with real-time state, mock payments,
// simulated route optimization, and interactive campus tracking map.
// ==========================================================================

const { useState, useEffect, useRef, useMemo } = React;

// 1. CAMPUS BUILDINGS CONFIGURATION (Coordinates for SVG Mapping)
const CAMPUS_BUILDINGS = {
    library: { id: 'library', name: 'Campus Library', x: 100, y: 100, type: 'academic' },
    dining_hall: { id: 'dining_hall', name: 'Dining Hall Central', x: 280, y: 80, type: 'dining' },
    science_center: { id: 'science_center', name: 'Science Center', x: 420, y: 140, type: 'academic' },
    engineering_lab: { id: 'engineering_lab', name: 'Engineering Lab', x: 120, y: 260, type: 'academic' },
    dorm_a: { id: 'dorm_a', name: 'Dorm Block A (North)', x: 260, y: 220, type: 'residential' },
    dorm_b: { id: 'dorm_b', name: 'Dorm Block B (South)', x: 380, y: 280, type: 'residential' },
    student_union: { id: 'student_union', name: 'Student Union Hub', x: 240, y: 320, type: 'recreation' }
};

// Map paths between buildings (edges for visual routing)
const CAMPUS_ROADS = [
    { from: 'library', to: 'dining_hall' },
    { from: 'dining_hall', to: 'science_center' },
    { from: 'library', to: 'engineering_lab' },
    { from: 'engineering_lab', to: 'dorm_a' },
    { from: 'dorm_a', to: 'dorm_b' },
    { from: 'science_center', to: 'dorm_b' },
    { from: 'dorm_a', to: 'student_union' },
    { from: 'student_union', to: 'dorm_b' }
];

// Initial mock orders to enrich first-load dashboard content
const INITIAL_ORDERS = [
    {
        id: 'KK-7402',
        item: 'Chemistry Textbook',
        pickup: 'library',
        dropoff: 'dorm_a',
        price: 3.50,
        carbonSaved: 120, // in grams
        ecoRouting: true,
        preferences: ['eco', 'quiet'],
        status: 'completed',
        timestamp: '2 hours ago',
        runner: 'Sarah (Electric Scooter)'
    },
    {
        id: 'KK-8911',
        item: 'Soy Latte & Croissant',
        pickup: 'dining_hall',
        dropoff: 'engineering_lab',
        price: 5.25,
        carbonSaved: 0,
        ecoRouting: false,
        preferences: ['urgent'],
        status: 'completed',
        timestamp: '5 hours ago',
        runner: 'Dave (Walking)'
    },
    {
        id: 'KK-2041',
        item: 'Lab Goggles & Notebook',
        pickup: 'student_union',
        dropoff: 'science_center',
        price: 4.00,
        carbonSaved: 95,
        ecoRouting: true,
        preferences: ['eco'],
        status: 'completed',
        timestamp: 'Yesterday',
        runner: 'Sarah (Electric Scooter)'
    }
];

// Mock achievements/badges
const INITIAL_BADGES = [
    { id: 'eco_first', title: 'Eco Rookie', desc: 'Completed your first carbon-optimized delivery.', icon: 'fa-leaf', unlocked: true },
    { id: 'carbon_500', title: 'Carbon Guardian', desc: 'Saved more than 500g of CO2 emissions.', icon: 'fa-shield-halved', unlocked: true },
    { id: 'group_deliver', title: 'Logistics Legend', desc: 'Grouped 5 deliveries to reduce electric vehicle charge cycles.', icon: 'fa-circle-nodes', unlocked: false },
    { id: 'green_wallet', title: 'Green Tycoon', desc: 'Earned 100 Green Credits from campus logistics.', icon: 'fa-wallet', unlocked: false }
];

// APP ROOT
function App() {
    // Persistent state
    const [orders, setOrders] = useState(() => {
        const saved = localStorage.getItem('kk_orders');
        return saved ? JSON.parse(saved) : INITIAL_ORDERS;
    });

    const [wallet, setWallet] = useState(() => {
        const saved = localStorage.getItem('kk_wallet');
        return saved ? JSON.parse(saved) : { flexPoints: 24.50, greenCredits: 60 };
    });

    const [badges, setBadges] = useState(() => {
        const saved = localStorage.getItem('kk_badges');
        return saved ? JSON.parse(saved) : INITIAL_BADGES;
    });

    // Navigation & View Role States
    const [activeTab, setActiveTab] = useState('student'); // 'student' | 'runner' | 'ledger' | 'settings'
    const [userRole, setUserRole] = useState('student'); // 'student' | 'runner'
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);

    // Form inputs
    const [draftOrder, setDraftOrder] = useState({
        item: '',
        pickup: 'library',
        dropoff: 'dorm_a',
        ecoRouting: true,
        quietDelivery: false,
        handToMe: true
    });

    // Simulated Real-Time Tracking States
    const [trackingOrder, setTrackingOrder] = useState(null); // Active order being tracked
    const [courierPos, setCourierPos] = useState({ x: 0, y: 0 });
    const [courierProgress, setCourierProgress] = useState(0); // 0 to 100
    const [courierPath, setCourierPath] = useState([]);
    const [trackingStatus, setTrackingStatus] = useState('pending'); // pending -> at_pickup -> in_transit -> arrived -> completed

    // Payment details
    const [paymentMethod, setPaymentMethod] = useState('flex'); // 'flex' | 'card'
    const [cardDetails, setCardDetails] = useState({
        number: '',
        name: '',
        expiry: '',
        cvv: ''
    });
    const [isCardFlipped, setIsCardFlipped] = useState(false);

    // Notification toast
    const [notifications, setNotifications] = useState([]);

    // Save state helper
    useEffect(() => {
        localStorage.setItem('kk_orders', JSON.stringify(orders));
    }, [orders]);

    useEffect(() => {
        localStorage.setItem('kk_wallet', JSON.stringify(wallet));
    }, [wallet]);

    useEffect(() => {
        localStorage.setItem('kk_badges', JSON.stringify(badges));
    }, [badges]);

    // Push notification toast
    const showNotification = (message, type = 'info') => {
        const id = Date.now();
        setNotifications(prev => [...prev, { id, message, type }]);
        setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== id));
        }, 4000);
    };

    // Calculate dynamic pricing & carbon estimates based on draft selection
    const pricingCalculation = useMemo(() => {
        if (!draftOrder.pickup || !draftOrder.dropoff) return { price: 0, carbon: 0, time: 0 };
        
        const b1 = CAMPUS_BUILDINGS[draftOrder.pickup];
        const b2 = CAMPUS_BUILDINGS[draftOrder.dropoff];
        
        if (!b1 || !b2) return { price: 0, carbon: 0, time: 0 };

        // Simple straight line distance as building block
        const dist = Math.sqrt(Math.pow(b2.x - b1.x, 2) + Math.pow(b2.y - b1.y, 2));
        
        // Base rates
        let basePrice = 2.00 + (dist * 0.008);
        let carbonBase = dist * 0.55; // Grams of CO2 if doing an isolated gasoline scooter delivery

        if (draftOrder.ecoRouting) {
            // Eco-routing cuts cost because the path is combined/grouped with others,
            // and cuts carbon down dramatically because a single green electric vehicle handles it.
            basePrice -= 0.75; // discount
            carbonBase = carbonBase * 0.15; // 85% carbon savings!
        }

        return {
            price: Math.max(1.50, parseFloat(basePrice.toFixed(2))),
            carbonSaved: Math.round(dist * 0.55 - carbonBase),
            eta: Math.round(10 + (dist * 0.05))
        };
    }, [draftOrder]);

    // Real-Time Delivery Animation Simulator
    const startDeliverySimulation = (activeOrder) => {
        showNotification(`Order ${activeOrder.id} placed! Finding runner...`, 'info');
        setTrackingOrder(activeOrder);
        setTrackingStatus('pending');
        setCourierProgress(0);

        const pickupBuilding = CAMPUS_BUILDINGS[activeOrder.pickup];
        const dropoffBuilding = CAMPUS_BUILDINGS[activeOrder.dropoff];

        // Courier path starts at dining hall (base), goes to pickup, then dropoff
        const startX = CAMPUS_BUILDINGS.dining_hall.x;
        const startY = CAMPUS_BUILDINGS.dining_hall.y;

        const generatedPath = [];
        // Segment 1: Base to Pickup
        const stepsToPickup = 15;
        for (let i = 0; i <= stepsToPickup; i++) {
            const t = i / stepsToPickup;
            generatedPath.push({
                x: startX + (pickupBuilding.x - startX) * t,
                y: startY + (pickupBuilding.y - startY) * t,
                status: 'pending'
            });
        }
        
        // Segment 2: Pickup to Dropoff
        const stepsToDropoff = 35;
        for (let i = 1; i <= stepsToDropoff; i++) {
            const t = i / stepsToDropoff;
            generatedPath.push({
                x: pickupBuilding.x + (dropoffBuilding.x - pickupBuilding.x) * t,
                y: dropoffBuilding.y + (dropoffBuilding.y - pickupBuilding.y) * t,
                status: 'in_transit'
            });
        }

        setCourierPath(generatedPath);
        setCourierPos(generatedPath[0]);

        let step = 0;
        const interval = setInterval(() => {
            step++;
            if (step >= generatedPath.length) {
                clearInterval(interval);
                setCourierProgress(100);
                setTrackingStatus('completed');
                
                // Update order in state to completed
                setOrders(prev => prev.map(o => o.id === activeOrder.id ? { ...o, status: 'completed' } : o));
                
                // Add green credits if ecoRouting was selected
                if (activeOrder.ecoRouting) {
                    setWallet(prev => ({
                        ...prev,
                        greenCredits: prev.greenCredits + 15
                    }));
                    showNotification(`Eco-delivery complete! You saved ${activeOrder.carbonSaved}g CO2 & earned 15 Green Credits!`, 'success');
                    
                    // Check if carbon milestone unlocked
                    checkBadges();
                } else {
                    showNotification(`Delivery ${activeOrder.id} has arrived!`, 'success');
                }
                
                setTrackingOrder(null);
            } else {
                const currentPos = generatedPath[step];
                setCourierPos(currentPos);
                const progressPct = Math.round((step / (generatedPath.length - 1)) * 100);
                setCourierProgress(progressPct);

                // Transition states
                if (step < stepsToPickup) {
                    setTrackingStatus('pending');
                } else if (step === stepsToPickup) {
                    setTrackingStatus('at_pickup');
                    showNotification(`Runner arrived at ${pickupBuilding.name}. Picking up items.`, 'info');
                } else if (step > stepsToPickup && step < generatedPath.length - 5) {
                    setTrackingStatus('in_transit');
                } else if (step >= generatedPath.length - 5) {
                    setTrackingStatus('arrived');
                }
            }
        }, 400); // 400ms per frame
    };

    const checkBadges = () => {
        // Recalculate carbon savings from completed eco orders
        const ecoOrders = orders.filter(o => o.status === 'completed' && o.ecoRouting);
        const totalSaved = ecoOrders.reduce((sum, o) => sum + (o.carbonSaved || 0), 0);

        setBadges(prev => prev.map(badge => {
            if (badge.id === 'eco_first' && ecoOrders.length >= 1 && !badge.unlocked) {
                showNotification(`Badge Unlocked: ${badge.title}!`, 'success');
                return { ...badge, unlocked: true };
            }
            if (badge.id === 'carbon_500' && totalSaved >= 500 && !badge.unlocked) {
                showNotification(`Badge Unlocked: ${badge.title}!`, 'success');
                return { ...badge, unlocked: true };
            }
            return badge;
        }));
    };

    // Form submit handlers
    const handleOrderSubmit = (e) => {
        e.preventDefault();
        if (!draftOrder.item.trim()) {
            showNotification('Please enter delivery items', 'warning');
            return;
        }
        if (draftOrder.pickup === draftOrder.dropoff) {
            showNotification('Pickup and Dropoff locations must be different', 'warning');
            return;
        }

        // Open payment modal
        setPaymentModalOpen(true);
    };

    const handleConfirmPayment = () => {
        // Validate Payment
        if (paymentMethod === 'card') {
            if (!cardDetails.number || !cardDetails.name || !cardDetails.expiry || !cardDetails.cvv) {
                showNotification('Please fill in card details', 'warning');
                return;
            }
        } else {
            if (wallet.flexPoints < pricingCalculation.price) {
                showNotification('Insufficient Flex Points balance', 'warning');
                return;
            }
        }

        // Process Mock Payment
        if (paymentMethod === 'flex') {
            setWallet(prev => ({
                ...prev,
                flexPoints: parseFloat((prev.flexPoints - pricingCalculation.price).toFixed(2))
            }));
        }

        const newOrder = {
            id: `KK-${Math.floor(1000 + Math.random() * 9000)}`,
            item: draftOrder.item,
            pickup: draftOrder.pickup,
            dropoff: draftOrder.dropoff,
            price: pricingCalculation.price,
            carbonSaved: pricingCalculation.carbonSaved,
            ecoRouting: draftOrder.ecoRouting,
            preferences: [
                draftOrder.ecoRouting ? 'eco' : null,
                draftOrder.quietDelivery ? 'quiet' : null,
                !draftOrder.handToMe ? 'contactless' : 'hand-to-me'
            ].filter(Boolean),
            status: 'pending',
            timestamp: 'Just now',
            runner: draftOrder.ecoRouting ? 'Eco-Electric Cart (Route Grouped)' : 'Standard Runner (Express)'
        };

        setOrders(prev => [newOrder, ...prev]);
        setPaymentModalOpen(false);
        
        // Reset form
        setDraftOrder({
            item: '',
            pickup: 'library',
            dropoff: 'dorm_a',
            ecoRouting: true,
            quietDelivery: false,
            handToMe: true
        });

        // Trigger live simulation
        startDeliverySimulation(newOrder);
    };

    const toggleRole = () => {
        const nextRole = userRole === 'student' ? 'runner' : 'student';
        setUserRole(nextRole);
        setActiveTab(nextRole);
        showNotification(`Switched role to Campus ${nextRole.toUpperCase()}`, 'info');
    };

    // Memoize global statistics from orders
    const stats = useMemo(() => {
        const totalSaved = orders.filter(o => o.status === 'completed').reduce((acc, curr) => acc + (curr.carbonSaved || 0), 0);
        const activeCount = orders.filter(o => o.status !== 'completed').length;
        const totalCost = orders.filter(o => o.status === 'completed').reduce((acc, curr) => acc + curr.price, 0);

        return {
            carbonSaved: totalSaved,
            activeDeliveries: activeCount,
            creditsEarned: wallet.greenCredits,
            totalSpend: parseFloat(totalCost.toFixed(2))
        };
    }, [orders, wallet]);

    // Handle runner accepting mock packages
    const handleAcceptTask = (orderId) => {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'in-transit', runner: 'You (Eco-Electric Vehicle)' } : o));
        showNotification(`You accepted task ${orderId}. Optimizing route...`, 'success');
        
        // Mock starting delivery simulation for this accepted order
        const acceptedOrder = orders.find(o => o.id === orderId);
        if (acceptedOrder) {
            startDeliverySimulation({ ...acceptedOrder, status: 'in-transit', runner: 'You (Eco-Electric Vehicle)' });
        }
    };

    return (
        <div className="app-container">
            {/* Sidebar Navigation */}
            <aside className="sidebar">
                <div className="brand-section">
                    <div className="brand-logo-container">
                        <i className="fa-solid fa-door-closed"></i>
                    </div>
                    <div>
                        <h2 className="brand-name">Knock Knock</h2>
                        <span className="brand-badge">Eco Logistics</span>
                    </div>
                </div>

                <nav className="nav-links">
                    {userRole === 'student' ? (
                        <React.Fragment>
                            <li className={`nav-item ${activeTab === 'student' ? 'active' : ''}`}>
                                <button onClick={() => setActiveTab('student')}>
                                    <i className="fa-solid fa-cart-shopping"></i> Request Delivery
                                </button>
                            </li>
                            <li className={`nav-item ${activeTab === 'ledger' ? 'active' : ''}`}>
                                <button onClick={() => setActiveTab('ledger')}>
                                    <i className="fa-solid fa-leaf"></i> Campus Green Ledger
                                </button>
                            </li>
                        </React.Fragment>
                    ) : (
                        <React.Fragment>
                            <li className={`nav-item ${activeTab === 'runner' ? 'active' : ''}`}>
                                <button onClick={() => setActiveTab('runner')}>
                                    <i className="fa-solid fa-route"></i> Runner Tasks
                                </button>
                            </li>
                            <li className={`nav-item ${activeTab === 'ledger' ? 'active' : ''}`}>
                                <button onClick={() => setActiveTab('ledger')}>
                                    <i className="fa-solid fa-leaf"></i> Eco Achievements
                                </button>
                            </li>
                        </React.Fragment>
                    )}
                    <li className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}>
                        <button onClick={() => setActiveTab('settings')}>
                            <i className="fa-solid fa-sliders"></i> Customizable Prefs
                        </button>
                    </li>
                </nav>

                <div className="user-profile-section">
                    <div className="profile-avatar">
                        {userRole === 'student' ? 'ST' : 'RN'}
                    </div>
                    <div className="profile-info">
                        <span className="profile-name">Alex Rivera</span>
                        <span className="profile-role">Campus {userRole === 'student' ? 'Student' : 'Courier'}</span>
                    </div>
                    <button className="role-toggle-btn" title="Toggle student/runner view" onClick={toggleRole}>
                        <i className="fa-solid fa-arrows-rotate"></i>
                    </button>
                </div>
            </aside>

            {/* Main Content Pane */}
            <main className="main-content">
                {/* Global Header */}
                <div className="header-container">
                    <div>
                        <h1 className="page-title">
                            {activeTab === 'student' && "Campus Eco-Delivery"}
                            {activeTab === 'runner' && "Logistics & Routing Dashboard"}
                            {activeTab === 'ledger' && "Campus Carbon Savings Ledger"}
                            {activeTab === 'settings' && "Customizable Preferences"}
                        </h1>
                        <p className="page-subtitle">
                            {activeTab === 'student' && "Request immediate deliveries or group shipments to save carbon footprints."}
                            {activeTab === 'runner' && "View optimal carbon groupings and manage campus delivery requests."}
                            {activeTab === 'ledger' && "Track collective student efforts in reducing carbon emissions."}
                            {activeTab === 'settings' && "Manage your delivery default configurations and safety settings."}
                        </p>
                    </div>

                    <div className="wallet-badge" title="Campus Card Balance & Green Credits">
                        <i className="fa-solid fa-credit-card"></i>
                        <span>${wallet.flexPoints.toFixed(2)} Flex</span>
                        <div style={{ borderLeft: '1px solid rgba(255,255,255,0.1)', height: '16px', margin: '0 8px' }}></div>
                        <i className="fa-solid fa-leaf" style={{ color: 'var(--color-success)' }}></i>
                        <span style={{ color: 'var(--text-primary)' }}>{wallet.greenCredits} Credits</span>
                    </div>
                </div>

                {/* Toast Notification Container */}
                <div className="notification-container">
                    {notifications.map(n => (
                        <div key={n.id} className={`notification-toast ${n.type}`}>
                            <i className={`fa-solid ${
                                n.type === 'success' ? 'fa-circle-check' :
                                n.type === 'warning' ? 'fa-triangle-exclamation' : 'fa-circle-info'
                            }`} style={{ color: n.type === 'success' ? 'var(--color-success)' : n.type === 'warning' ? 'var(--color-warning)' : 'var(--color-primary)' }}></i>
                            <span>{n.message}</span>
                        </div>
                    ))}
                </div>

                {/* TAB 1: STUDENT DASHBOARD */}
                {activeTab === 'student' && (
                    <div className="dashboard-grid">
                        <div>
                            {/* Request Form */}
                            <div className="glass-panel section-card">
                                <h3 className="section-title"><i className="fa-solid fa-paper-plane"></i> Request New Delivery</h3>
                                <form onSubmit={handleOrderSubmit}>
                                    <div className="form-group">
                                        <label className="form-label">Deliverable Items</label>
                                        <input
                                            type="text"
                                            className="form-input"
                                            placeholder="e.g. Textbook, Charger, Dining order, Coffee..."
                                            value={draftOrder.item}
                                            onChange={e => setDraftOrder({...draftOrder, item: e.target.value})}
                                            required
                                        />
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                                        <div className="form-group">
                                            <label className="form-label">Pickup Hub</label>
                                            <select
                                                className="form-select"
                                                value={draftOrder.pickup}
                                                onChange={e => setDraftOrder({...draftOrder, pickup: e.target.value})}
                                            >
                                                {Object.values(CAMPUS_BUILDINGS).map(b => (
                                                    <option key={b.id} value={b.id}>{b.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Dropoff Hub</label>
                                            <select
                                                className="form-select"
                                                value={draftOrder.dropoff}
                                                onChange={e => setDraftOrder({...draftOrder, dropoff: e.target.value})}
                                            >
                                                {Object.values(CAMPUS_BUILDINGS).map(b => (
                                                    <option key={b.id} value={b.id}>{b.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <label className="form-label">Customizable Delivery Preferences</label>
                                    <div className="preferences-grid">
                                        <div
                                            className={`preference-option eco ${draftOrder.ecoRouting ? 'selected' : ''}`}
                                            onClick={() => setDraftOrder({...draftOrder, ecoRouting: !draftOrder.ecoRouting})}
                                        >
                                            <div className="preference-checkbox">
                                                {draftOrder.ecoRouting && <i className="fa-solid fa-check"></i>}
                                            </div>
                                            <div className="pref-details">
                                                <span className="pref-title"><i className="fa-solid fa-leaf" style={{ color: 'var(--color-success)', marginRight: '4px' }}></i> Carbon-Optimized</span>
                                                <span className="pref-desc">Group delivery in electric vehicles. Saves CO2.</span>
                                            </div>
                                        </div>

                                        <div
                                            className={`preference-option ${draftOrder.quietDelivery ? 'selected' : ''}`}
                                            onClick={() => setDraftOrder({...draftOrder, quietDelivery: !draftOrder.quietDelivery})}
                                        >
                                            <div className="preference-checkbox">
                                                {draftOrder.quietDelivery && <i className="fa-solid fa-check"></i>}
                                            </div>
                                            <div className="pref-details">
                                                <span className="pref-title"><i className="fa-solid fa-volume-mute" style={{ marginRight: '4px' }}></i> Quiet Delivery</span>
                                                <span className="pref-desc">Leave package at door quietly; do not knock.</span>
                                            </div>
                                        </div>

                                        <div
                                            className={`preference-option ${draftOrder.handToMe ? 'selected' : ''}`}
                                            onClick={() => setDraftOrder({...draftOrder, handToMe: !draftOrder.handToMe})}
                                        >
                                            <div className="preference-checkbox">
                                                {draftOrder.handToMe && <i className="fa-solid fa-check"></i>}
                                            </div>
                                            <div className="pref-details">
                                                <span className="pref-title"><i className="fa-solid fa-handshake" style={{ marginRight: '4px' }}></i> Hand to Me</span>
                                                <span className="pref-desc">Meet runner directly for secure transfer.</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Estimated Panel */}
                                    <div className="summary-panel">
                                        <div className="summary-row">
                                            <span style={{ color: 'var(--text-secondary)' }}>Base Delivery Tariff:</span>
                                            <span>${(pricingCalculation.price + (draftOrder.ecoRouting ? 0.75 : 0)).toFixed(2)}</span>
                                        </div>
                                        {draftOrder.ecoRouting && (
                                            <div className="summary-row eco-bonus">
                                                <span>Eco-Grouping Credit Discount:</span>
                                                <span>-$0.75</span>
                                            </div>
                                        )}
                                        <div className="summary-row">
                                            <span style={{ color: 'var(--text-secondary)' }}>Estimated Carbon Reduction:</span>
                                            <span style={{ color: draftOrder.ecoRouting ? 'var(--color-success)' : 'var(--text-muted)' }}>
                                                {draftOrder.ecoRouting ? `Saved ${pricingCalculation.carbonSaved}g CO2` : '0g (Solo runner)'}
                                            </span>
                                        </div>
                                        <div className="summary-row total">
                                            <span>Total Est. Fare:</span>
                                            <span>${pricingCalculation.price.toFixed(2)}</span>
                                        </div>
                                    </div>

                                    <button type="submit" className="btn-primary">
                                        <i className="fa-solid fa-circle-check"></i> Proceed to Secure Payment
                                    </button>
                                </form>
                            </div>
                        </div>

                        {/* Map & Real-time tracking panel */}
                        <div>
                            <div className="glass-panel section-card eco-border" style={{ height: '100%' }}>
                                <h3 className="section-title eco-text">
                                    <i className="fa-solid fa-location-crosshairs"></i> Real-Time Campus Tracker
                                </h3>

                                <div className="map-container">
                                    {/* Interactive SVG Campus Layout */}
                                    <svg className="map-svg" viewBox="0 0 500 400">
                                        {/* Roads (Background grid) */}
                                        {CAMPUS_ROADS.map((road, index) => {
                                            const b1 = CAMPUS_BUILDINGS[road.from];
                                            const b2 = CAMPUS_BUILDINGS[road.to];
                                            return (
                                                <line
                                                    key={index}
                                                    x1={b1.x}
                                                    y1={b1.y}
                                                    x2={b2.x}
                                                    y2={b2.y}
                                                    className="map-road"
                                                />
                                            );
                                        })}

                                        {/* Optimized Route highlight */}
                                        {trackingOrder && trackingOrder.ecoRouting && (
                                            <line
                                                x1={CAMPUS_BUILDINGS[trackingOrder.pickup].x}
                                                y1={CAMPUS_BUILDINGS[trackingOrder.pickup].y}
                                                x2={CAMPUS_BUILDINGS[trackingOrder.dropoff].x}
                                                y2={CAMPUS_BUILDINGS[trackingOrder.dropoff].y}
                                                className="map-road-optimized"
                                            />
                                        )}

                                        {/* Direct path visualizer */}
                                        {trackingOrder && !trackingOrder.ecoRouting && (
                                            <line
                                                x1={CAMPUS_BUILDINGS[trackingOrder.pickup].x}
                                                y1={CAMPUS_BUILDINGS[trackingOrder.pickup].y}
                                                x2={CAMPUS_BUILDINGS[trackingOrder.dropoff].x}
                                                y2={CAMPUS_BUILDINGS[trackingOrder.dropoff].y}
                                                className="map-road-direct"
                                            />
                                        )}

                                        {/* Buildings nodes */}
                                        {Object.values(CAMPUS_BUILDINGS).map(b => {
                                            let isHighlight = false;
                                            if (trackingOrder) {
                                                isHighlight = trackingOrder.pickup === b.id || trackingOrder.dropoff === b.id;
                                            }
                                            return (
                                                <g key={b.id}>
                                                    <circle
                                                        cx={b.x}
                                                        cy={b.y}
                                                        r={isHighlight ? 12 : 9}
                                                        className="map-building"
                                                        style={{
                                                            fill: isHighlight ? 'var(--color-primary)' : '',
                                                            stroke: isHighlight ? 'white' : ''
                                                        }}
                                                    />
                                                    <text x={b.x} y={b.y - 14} className="building-label">
                                                        {b.name}
                                                    </text>
                                                </g>
                                            );
                                        })}

                                        {/* Courier animated node */}
                                        {trackingOrder && (
                                            <circle
                                                cx={courierPos.x}
                                                cy={courierPos.y}
                                                r={6}
                                                className="courier-node"
                                            />
                                        )}
                                    </svg>
                                </div>

                                {/* Tracking Info HUD */}
                                {trackingOrder ? (
                                    <div className="tracking-hud">
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <h4 style={{ fontWeight: 700 }}>Order {trackingOrder.id}</h4>
                                            <span style={{ fontSize: '0.8rem', color: 'var(--color-success)', fontWeight: 'bold' }}>
                                                {trackingOrder.ecoRouting ? 'Eco-Route Optimized' : 'Direct Trip'}
                                            </span>
                                        </div>
                                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
                                            Delivering: <strong style={{ color: 'var(--text-primary)' }}>{trackingOrder.item}</strong>
                                        </p>

                                        {/* Status Progress Bubble Timeline */}
                                        <div className="status-timeline">
                                            <div className="status-progress-fill" style={{ width: `${courierProgress}%` }}></div>
                                            <div className={`timeline-step ${courierProgress >= 0 ? 'completed' : ''} ${trackingStatus === 'pending' ? 'active' : ''}`}>
                                                <div className="step-bubble">1</div>
                                                <span className="step-label">Assigned</span>
                                            </div>
                                            <div className={`timeline-step ${courierProgress >= 30 ? 'completed' : ''} ${trackingStatus === 'at_pickup' ? 'active' : ''}`}>
                                                <div className="step-bubble">2</div>
                                                <span className="step-label">At Pickup</span>
                                            </div>
                                            <div className={`timeline-step ${courierProgress >= 50 ? 'completed' : ''} ${trackingStatus === 'in_transit' ? 'active' : ''}`}>
                                                <div className="step-bubble">3</div>
                                                <span className="step-label">Transit</span>
                                            </div>
                                            <div className={`timeline-step ${courierProgress >= 90 ? 'completed' : ''} ${trackingStatus === 'arrived' ? 'active' : ''}`}>
                                                <div className="step-bubble">4</div>
                                                <span className="step-label">Arrived</span>
                                            </div>
                                        </div>

                                        <div className="tracking-meta-grid">
                                            <div className="meta-field">
                                                <span className="meta-field-label">Assigned Runner</span>
                                                <span className="meta-field-value">{trackingOrder.runner}</span>
                                            </div>
                                            <div className="meta-field">
                                                <span className="meta-field-label">Carbon Offset</span>
                                                <span className="meta-field-value" style={{ color: 'var(--color-success)' }}>
                                                    {trackingOrder.ecoRouting ? `Saved ${trackingOrder.carbonSaved}g CO2` : 'None (Solo run)'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
                                        <i className="fa-solid fa-satellite-dish" style={{ fontSize: '2.5rem', marginBottom: '16px', color: 'var(--text-muted)' }}></i>
                                        <p style={{ fontWeight: 500 }}>No active deliveries currently being simulated.</p>
                                        <p style={{ fontSize: '0.8rem', marginTop: '6px' }}>Request a delivery above and finalize mock payment to watch real-time logistics.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 2: RUNNER VIEW */}
                {activeTab === 'runner' && (
                    <div className="dashboard-grid">
                        {/* Tasks list */}
                        <div>
                            <div className="glass-panel section-card">
                                <h3 className="section-title"><i className="fa-solid fa-list-check"></i> Pending Delivery Tasks</h3>
                                <ul className="runner-task-list">
                                    {orders.filter(o => o.status !== 'completed').length === 0 ? (
                                        <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
                                            <i className="fa-solid fa-circle-check" style={{ fontSize: '2.5rem', color: 'var(--color-success)', marginBottom: '16px' }}></i>
                                            <p style={{ fontWeight: 600 }}>All campus deliveries assigned and completed!</p>
                                            <p style={{ fontSize: '0.8rem', marginTop: '6px' }}>Toggle to Student Dashboard to request more shipments.</p>
                                        </div>
                                    ) : (
                                        orders.filter(o => o.status !== 'completed').map(order => (
                                            <li key={order.id} className={`task-item ${order.ecoRouting ? 'grouped' : ''}`}>
                                                <div className="task-meta-left">
                                                    <div className="task-type-badge">
                                                        <i className={`fa-solid ${order.ecoRouting ? 'fa-leaf' : 'fa-truck-fast'}`}></i>
                                                    </div>
                                                    <div className="task-text">
                                                        <span className="task-title">{order.item}</span>
                                                        <span className="task-path">
                                                            {CAMPUS_BUILDINGS[order.pickup].name} <i className="fa-solid fa-arrow-right-long" style={{ margin: '0 4px' }}></i> {CAMPUS_BUILDINGS[order.dropoff].name}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="task-meta-right">
                                                    {order.ecoRouting && <span className="task-carbon-tag">Eco-Grouped (-{order.carbonSaved}g)</span>}
                                                    <button className="btn-secondary" onClick={() => handleAcceptTask(order.id)}>
                                                        Accept Delivery
                                                    </button>
                                                </div>
                                            </li>
                                        ))
                                    )}
                                </ul>
                            </div>
                        </div>

                        {/* Route optimization details */}
                        <div>
                            <div className="glass-panel section-card eco-border">
                                <h3 className="section-title eco-text"><i className="fa-solid fa-network-wired"></i> Route Optimization Engine</h3>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                                    Knock Knock Groups regional shipments to compile single-runner loop paths instead of individual two-way trips, optimizing grid efficiency.
                                </p>

                                <div className="route-opt-diagram">
                                    <div className="opt-route-bar">
                                        <div className="route-header">
                                            <span>Direct Separate Trips (Solo)</span>
                                            <span style={{ color: 'var(--color-danger)' }}>4.2 km total path</span>
                                        </div>
                                        <div className="route-bar-track">
                                            <div className="route-bar-fill direct" style={{ width: '100%' }}></div>
                                        </div>
                                    </div>

                                    <div className="opt-route-bar">
                                        <div className="route-header">
                                            <span>Knock Knock Optimized (Grouped)</span>
                                            <span style={{ color: 'var(--color-success)' }}>1.6 km optimized path</span>
                                        </div>
                                        <div className="route-bar-track">
                                            <div className="route-bar-fill optimized" style={{ width: '38%' }}></div>
                                        </div>
                                    </div>

                                    <div className="opt-savings-banner">
                                        <i className="fa-solid fa-circle-nodes"></i>
                                        <span>Carbon Footprint reduction of 62% per delivery grouped.</span>
                                    </div>
                                </div>

                                <div className="stats-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: 0 }}>
                                    <div className="stat-card info" style={{ padding: '16px', borderRadius: 'var(--radius-sm)' }}>
                                        <div className="stat-details">
                                            <span className="stat-value">62%</span>
                                            <span className="stat-label">Grid Efficacy</span>
                                        </div>
                                    </div>
                                    <div className="stat-card eco" style={{ padding: '16px', borderRadius: 'var(--radius-sm)' }}>
                                        <div className="stat-details">
                                            <span className="stat-value">0.78g</span>
                                            <span className="stat-label">CO2 per meter</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 3: CAMPUS LEDGER */}
                {activeTab === 'ledger' && (
                    <React.Fragment>
                        {/* Summary Metrics Grid */}
                        <div className="stats-grid">
                            <div className="glass-panel stat-card eco">
                                <div className="stat-icon-box">
                                    <i className="fa-solid fa-leaf"></i>
                                </div>
                                <div className="stat-details">
                                    <span className="stat-value">{stats.carbonSaved}g CO2</span>
                                    <span className="stat-label">Total Carbon Avoided</span>
                                </div>
                            </div>

                            <div className="glass-panel stat-card primary">
                                <div className="stat-icon-box">
                                    <i className="fa-solid fa-earth-americas"></i>
                                </div>
                                <div className="stat-details">
                                    <span className="stat-value">{orders.filter(o => o.status === 'completed' && o.ecoRouting).length}</span>
                                    <span className="stat-label">Eco-Deliveries Completed</span>
                                </div>
                            </div>

                            <div className="glass-panel stat-card warning">
                                <div className="stat-icon-box">
                                    <i className="fa-solid fa-award"></i>
                                </div>
                                <div className="stat-details">
                                    <span className="stat-value">
                                        {badges.filter(b => b.unlocked).length} / {badges.length}
                                    </div>
                                    <span className="stat-label">Milestones Unlocked</span>
                                </div>
                            </div>

                            <div className="glass-panel stat-card info">
                                <div className="stat-icon-box">
                                    <i className="fa-solid fa-wallet"></i>
                                </div>
                                <div className="stat-details">
                                    <span className="stat-value">{wallet.greenCredits}</span>
                                    <span className="stat-label">Redeemable Credits</span>
                                </div>
                            </div>
                        </div>

                        {/* Achievements & Ledger List */}
                        <div className="dashboard-grid">
                            <div className="glass-panel section-card">
                                <h3 className="section-title"><i className="fa-solid fa-award"></i> Eco Achievements & Milestones</h3>
                                <div className="milestones-grid">
                                    {badges.map(b => (
                                        <div key={b.id} className={`glass-panel milestone-card ${b.unlocked ? 'unlocked' : 'locked'}`}>
                                            <div className="milestone-badge-box">
                                                <i className={`fa-solid ${b.icon}`}></i>
                                            </div>
                                            <h4 className="milestone-title">{b.title}</h4>
                                            <p className="milestone-desc">{b.desc}</p>
                                            <span className="milestone-status">{b.unlocked ? 'Unlocked' : 'Locked'}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="glass-panel section-card">
                                <h3 className="section-title"><i className="fa-solid fa-history"></i> Carbon Ledger History</h3>
                                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                    {orders.filter(o => o.status === 'completed').map((order, i) => (
                                        <li key={i} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
                                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{order.item}</span>
                                                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{order.timestamp}</span>
                                            </div>
                                            <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                                                <span style={{ fontSize: '0.9rem', fontWeight: 700, color: order.ecoRouting ? 'var(--color-success)' : 'var(--text-muted)' }}>
                                                    {order.ecoRouting ? `-${order.carbonSaved}g CO2` : '0g CO2'}
                                                </span>
                                                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                                                    ${order.price.toFixed(2)}
                                                </span>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </React.Fragment>
                )}

                {/* TAB 4: SETTINGS & CUSTOM PREFERENCES */}
                {activeTab === 'settings' && (
                    <div className="glass-panel section-card" style={{ maxWidth: '800px', margin: '0 auto' }}>
                        <h3 className="section-title"><i className="fa-solid fa-gears"></i> Customizable Service Preferences</h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '25px' }}>
                            Adjust defaults to match your specific logistics requirements. Preferences are cached locally.
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Auto Eco-Grouping Option</span>
                                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Automatically select carbon-optimized path for discounts.</span>
                                </div>
                                <button
                                    className="btn-secondary"
                                    onClick={() => {
                                        setDraftOrder(prev => ({ ...prev, ecoRouting: !prev.ecoRouting }));
                                        showNotification('Default Eco-routing toggled!', 'success');
                                    }}
                                >
                                    {draftOrder.ecoRouting ? 'Enabled' : 'Disabled'}
                                </button>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Silent Drop-off</span>
                                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Instruct riders to leave package silently without knocking.</span>
                                </div>
                                <button
                                    className="btn-secondary"
                                    onClick={() => {
                                        setDraftOrder(prev => ({ ...prev, quietDelivery: !prev.quietDelivery }));
                                        showNotification('Silent drop-off preference updated!', 'success');
                                    }}
                                >
                                    {draftOrder.quietDelivery ? 'On' : 'Off'}
                                </button>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Physical Contact Delivery</span>
                                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Require verification by handing the shipment directly to you.</span>
                                </div>
                                <button
                                    className="btn-secondary"
                                    onClick={() => {
                                        setDraftOrder(prev => ({ ...prev, handToMe: !prev.handToMe }));
                                        showNotification('Hand-to-me preference updated!', 'success');
                                    }}
                                >
                                    {draftOrder.handToMe ? 'Required' : 'Contactless'}
                                </button>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Clear Cache Data</span>
                                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Reset mock transaction balances and transaction lists.</span>
                                </div>
                                <button
                                    className="btn-secondary"
                                    style={{ borderColor: 'var(--color-danger)', color: 'var(--color-danger)' }}
                                    onClick={() => {
                                        localStorage.clear();
                                        setOrders(INITIAL_ORDERS);
                                        setWallet({ flexPoints: 24.50, greenCredits: 60 });
                                        setBadges(INITIAL_BADGES);
                                        showNotification('Cache purged! Application state reset.', 'warning');
                                    }}
                                >
                                    Reset App
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {/* --- 14. SECURE PAYMENT DIALOG MODAL --- */}
            {paymentModalOpen && (
                <div className="modal-overlay">
                    <div className="glass-panel payment-modal" style={{ background: '#0F172A' }}>
                        <button className="close-modal-btn" onClick={() => setPaymentModalOpen(false)}>
                            <i className="fa-solid fa-xmark"></i>
                        </button>
                        
                        <h3 className="section-title" style={{ marginBottom: '10px' }}><i className="fa-solid fa-shield-halved"></i> Secure Payment Gateway</h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '20px' }}>
                            Authorized secure simulation. Select mock balance profile or test visa card.
                        </p>

                        <div className="payment-toggle">
                            <button
                                className={paymentMethod === 'flex' ? 'active' : ''}
                                onClick={() => setPaymentMethod('flex')}
                            >
                                Campus Card Flex
                            </button>
                            <button
                                className={paymentMethod === 'card' ? 'active' : ''}
                                onClick={() => setPaymentMethod('card')}
                            >
                                Credit / Debit Card
                            </button>
                        </div>

                        {/* Card Graphic View */}
                        {paymentMethod === 'card' ? (
                            <React.Fragment>
                                <div className={`credit-card-wrapper ${isCardFlipped ? 'flipped' : ''}`}>
                                    <div className="credit-card-graphic">
                                        {/* Front Face */}
                                        <div className="card-face front">
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div className="card-chip"></div>
                                                <span className="card-brand">VISA</span>
                                            </div>
                                            <div className="card-number-display">
                                                {cardDetails.number || '•••• •••• •••• ••••'}
                                            </div>
                                            <div className="card-bottom-row">
                                                <div className="card-holder">
                                                    <span className="card-lbl">Card Holder</span>
                                                    <span className="card-val">{cardDetails.name || 'FULL NAME'}</span>
                                                </div>
                                                <div className="card-expiry">
                                                    <span className="card-lbl">Expires</span>
                                                    <span className="card-val">{cardDetails.expiry || 'MM/YY'}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Back Face */}
                                        <div className="card-face back">
                                            <div className="card-magnetic-stripe"></div>
                                            <div className="card-signature-area">
                                                <span className="card-cvv-display">{cardDetails.cvv || '•••'}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Form Fields */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="Card Number"
                                        maxLength="19"
                                        value={cardDetails.number}
                                        onChange={e => {
                                            let v = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
                                            let matches = v.match(/\d{4,16}/g);
                                            let match = matches && matches[0] || '';
                                            let parts = [];
                                            for (let i=0, len=match.length; i<len; i+=4) {
                                                parts.push(match.substring(i, i+4));
                                            }
                                            if (parts.length > 0) {
                                                setCardDetails({ ...cardDetails, number: parts.join(' ') });
                                            } else {
                                                setCardDetails({ ...cardDetails, number: e.target.value });
                                            }
                                        }}
                                        required
                                    />
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="Cardholder Name"
                                        value={cardDetails.name}
                                        onChange={e => setCardDetails({ ...cardDetails, name: e.target.value.toUpperCase() })}
                                        required
                                    />
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                        <input
                                            type="text"
                                            className="form-input"
                                            placeholder="MM/YY"
                                            maxLength="5"
                                            value={cardDetails.expiry}
                                            onChange={e => setCardDetails({ ...cardDetails, expiry: e.target.value })}
                                            required
                                        />
                                        <input
                                            type="password"
                                            className="form-input"
                                            placeholder="CVV"
                                            maxLength="3"
                                            value={cardDetails.cvv}
                                            onFocus={() => setIsCardFlipped(true)}
                                            onBlur={() => setIsCardFlipped(false)}
                                            onChange={e => setCardDetails({ ...cardDetails, cvv: e.target.value })}
                                            required
                                        />
                                    </div>
                                </div>
                            </React.Fragment>
                        ) : (
                            <div className="campus-card-graphic">
                                <div className="campus-title-row">
                                    <span className="campus-uni-title">WEST CAMPUS UNIVERSITY</span>
                                    <i className="fa-solid fa-graduation-cap" style={{ fontSize: '1.2rem' }}></i>
                                </div>

                                <div className="campus-card-body">
                                    <div className="campus-card-avatar">
                                        <i className="fa-solid fa-user-graduate"></i>
                                    </div>
                                    <div className="campus-card-meta">
                                        <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Alex Rivera</span>
                                        <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.7)' }}>ID: #2059302A</span>
                                    </div>
                                </div>

                                <div className="flex-balance-box">
                                    <span className="card-lbl" style={{ color: 'rgba(255,255,255,0.8)' }}>Flex points balance</span>
                                    <div className="flex-balance-val">${wallet.flexPoints.toFixed(2)}</div>
                                </div>
                            </div>
                        )}

                        <div style={{ marginTop: '25px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1.1rem' }}>
                                <span>Charged total:</span>
                                <span style={{ color: 'var(--color-primary)' }}>${pricingCalculation.price.toFixed(2)}</span>
                            </div>
                            <button className="btn-primary" onClick={handleConfirmPayment}>
                                <i className="fa-solid fa-lock"></i> Authorize Transaction
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// 2. RENDER REACT APP
const rootEl = document.getElementById('root');
const root = ReactDOM.createRoot(rootEl);
root.render(<App />);

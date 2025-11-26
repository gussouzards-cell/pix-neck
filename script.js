// Estado do caixa eletrônico
let balance = 0;
let transactions = [];
let cardData = null;
let cardPassword = '';
let currentPassword = '';
let balanceVisible = true;
let transferData = null;
let investments = [];
let currentInvestAsset = null;
let assetCharts = {};

// Sistema de sessão
let sessionActive = false;
let sessionTimer = null;
let sessionTimeLeft = 8 * 60; // 8 minutos em segundos
let sessionWarningShown = false;
const SESSION_DURATION = 8 * 60; // 8 minutos
const WARNING_TIME = 60; // Avisar quando restar 1 minuto

// Sistema de contas
let currentAccount = null;
let currentUserName = '';
let allAccounts = []; // Lista de todas as contas cadastradas

// Ativos disponíveis
const availableAssets = [
    {
        id: 'PETR4',
        name: 'Petrobras',
        code: 'PETR4',
        type: 'Ação',
        price: 32.45,
        variation: 2.35,
        history: [30.10, 30.85, 31.20, 31.75, 32.10, 32.45]
    },
    {
        id: 'VALE3',
        name: 'Vale',
        code: 'VALE3',
        type: 'Ação',
        price: 68.90,
        variation: -1.25,
        history: [69.80, 69.50, 69.20, 69.00, 68.95, 68.90]
    },
    {
        id: 'ITUB4',
        name: 'Itaú Unibanco',
        code: 'ITUB4',
        type: 'Ação',
        price: 28.75,
        variation: 0.85,
        history: [28.50, 28.55, 28.60, 28.65, 28.70, 28.75]
    },
    {
        id: 'BBDC4',
        name: 'Bradesco',
        code: 'BBDC4',
        type: 'Ação',
        price: 15.20,
        variation: 1.65,
        history: [14.95, 15.00, 15.05, 15.10, 15.15, 15.20]
    },
    {
        id: 'CDB',
        name: 'CDB 120% CDI',
        code: 'CDB',
        type: 'Renda Fixa',
        price: 1000.00,
        variation: 0.15,
        history: [999.85, 999.90, 999.92, 999.95, 999.98, 1000.00]
    },
    {
        id: 'LCI',
        name: 'LCI 95% CDI',
        code: 'LCI',
        type: 'Renda Fixa',
        price: 1000.00,
        variation: 0.12,
        history: [999.88, 999.90, 999.92, 999.94, 999.96, 1000.00]
    },
    {
        id: 'BTC',
        name: 'Bitcoin',
        code: 'BTC',
        type: 'Criptomoeda',
        price: 285450.00,
        variation: 3.45,
        history: [276000, 278500, 280000, 282000, 283500, 285450]
    },
    {
        id: 'ETH',
        name: 'Ethereum',
        code: 'ETH',
        type: 'Criptomoeda',
        price: 12450.00,
        variation: -0.85,
        history: [12550, 12500, 12480, 12460, 12455, 12450]
    }
];

// Carregar dados do localStorage ao iniciar
function loadData(accountKey) {
    if (!accountKey) return;
    
    const savedBalance = localStorage.getItem(`pixNeckBalance_${accountKey}`);
    const savedTransactions = localStorage.getItem(`pixNeckTransactions_${accountKey}`);
    const savedCardData = localStorage.getItem(`pixNeckCard_${accountKey}`);
    const savedPassword = localStorage.getItem(`pixNeckPassword_${accountKey}`);
    const savedInvestments = localStorage.getItem(`pixNeckInvestments_${accountKey}`);
    
    // Resetar valores
    balance = 0;
    transactions = [];
    cardData = null;
    cardPassword = '';
    investments = [];
    
    if (savedBalance) {
        balance = parseFloat(savedBalance);
    }
    
    if (savedTransactions) {
        transactions = JSON.parse(savedTransactions);
    }
    
    if (savedCardData) {
        cardData = JSON.parse(savedCardData);
    }
    
    if (savedPassword) {
        cardPassword = savedPassword;
    }
    
    if (savedInvestments) {
        investments = JSON.parse(savedInvestments);
    }
    
    updateDisplay();
    updateCardView();
    updateInvestmentsView();
}

// Salvar dados no localStorage
function saveData() {
    if (!currentAccount) return;
    
    const accountKey = getAccountKey(currentAccount);
    localStorage.setItem(`pixNeckBalance_${accountKey}`, balance.toString());
    localStorage.setItem(`pixNeckTransactions_${accountKey}`, JSON.stringify(transactions));
    if (cardData) {
        localStorage.setItem(`pixNeckCard_${accountKey}`, JSON.stringify(cardData));
    }
    if (cardPassword) {
        localStorage.setItem(`pixNeckPassword_${accountKey}`, cardPassword);
    }
    localStorage.setItem(`pixNeckInvestments_${accountKey}`, JSON.stringify(investments));
    
    // Atualizar lista de contas
    registerAccount(currentAccount);
}

// Registrar conta na lista de contas cadastradas
function registerAccount(accountData) {
    loadAllAccounts();
    
    // Verificar se conta já está na lista
    const exists = allAccounts.find(acc => 
        acc.name === accountData.name && 
        acc.account === accountData.account && 
        acc.password === accountData.password
    );
    
    if (!exists) {
        allAccounts.push({
            name: accountData.name,
            account: accountData.account,
            password: accountData.password
        });
        saveAllAccounts();
    }
}

// Carregar todas as contas cadastradas
function loadAllAccounts() {
    const saved = localStorage.getItem('pixNeckAllAccounts');
    if (saved) {
        allAccounts = JSON.parse(saved);
    } else {
        allAccounts = [];
    }
}

// Salvar lista de contas
function saveAllAccounts() {
    localStorage.setItem('pixNeckAllAccounts', JSON.stringify(allAccounts));
}

// Gerar chave única da conta
function getAccountKey(accountData) {
    return `${accountData.name}_${accountData.account}_${accountData.password}`.replace(/\s+/g, '_').toLowerCase();
}

// Verificar se conta existe
function accountExists(name, account, password) {
    const accountData = { name, account, password };
    const accountKey = getAccountKey(accountData);
    const savedBalance = localStorage.getItem(`pixNeckBalance_${accountKey}`);
    return savedBalance !== null;
}

// Obter dados da conta
function getAccountData(name, account, password) {
    const accountData = { name, account, password };
    const accountKey = getAccountKey(accountData);
    return {
        key: accountKey,
        data: accountData
    };
}

// Navegação entre views
function showView(viewName, element) {
    // Verificar se há sessão ativa
    if (!sessionActive) {
        endSession();
        return;
    }
    
    // Esconder todas as views
    document.querySelectorAll('.view').forEach(view => {
        view.classList.remove('active');
    });
    
    // Mostrar view selecionada
    const targetView = document.getElementById(`view-${viewName}`);
    if (targetView) {
        targetView.classList.add('active');
    }
    
    // Atualizar botões de navegação
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    if (element && !element.classList.contains('btn-logout')) {
        element.classList.add('active');
    }
    
    // Se for a view de investimentos, atualizar
    if (viewName === 'investments') {
        setTimeout(() => updateInvestmentsView(), 100);
    }
    
    // Se for a view de contas, atualizar lista
    if (viewName === 'accounts') {
        setTimeout(() => renderAccountsList(), 100);
    }
    
    // Se for a view home, atualizar select de transferência
    if (viewName === 'home') {
        updateRecipientSelect();
    }
    
    // Se for a view admin, verificar permissões e atualizar informações
    if (viewName === 'admin') {
        // Verificar se é admin
        if (!currentAccount || !isAdminAccount(currentAccount.name, currentAccount.account, currentAccount.password)) {
            alert('Acesso negado! Apenas administradores podem acessar esta área.');
            showView('home', document.querySelector('.nav-btn'));
            return;
        }
        setTimeout(() => updateAdminInfo(), 100);
    }
}

// Atualizar informações do painel admin
function updateAdminInfo() {
    loadAllAccounts();
    const totalAccounts = allAccounts.length;
    document.getElementById('adminTotalAccounts').textContent = totalAccounts;
    
    // Contar itens no localStorage relacionados ao Pix Neck
    let storageCount = 0;
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('pixNeck')) {
            storageCount++;
        }
    }
    document.getElementById('adminStorageItems').textContent = storageCount;
}

// Toggle visibilidade do saldo
function toggleBalance() {
    balanceVisible = !balanceVisible;
    const balanceElement = document.getElementById('balance');
    const eyeIcon = document.getElementById('eyeIcon');
    
    if (balanceVisible) {
        balanceElement.textContent = formatCurrency(balance);
        eyeIcon.textContent = '👁️';
    } else {
        balanceElement.textContent = '••••••';
        eyeIcon.textContent = '👁️‍🗨️';
    }
}

// Atualizar exibição
function updateDisplay() {
    // Atualizar saldo
    const balanceElement = document.getElementById('balance');
    if (balanceVisible) {
        balanceElement.textContent = formatCurrency(balance);
    } else {
        balanceElement.textContent = '••••••';
    }
    
    // Atualizar histórico
    updateHistory();
}

// Formatar moeda
function formatCurrency(value) {
    return value.toFixed(2).replace('.', ',');
}

// Formatar CPF
function formatCPF(value) {
    value = value.replace(/\D/g, '');
    if (value.length <= 11) {
        value = value.replace(/(\d{3})(\d)/, '$1.$2');
        value = value.replace(/(\d{3})(\d)/, '$1.$2');
        value = value.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    }
    return value;
}

// Formatar telefone
function formatPhone(value) {
    value = value.replace(/\D/g, '');
    if (value.length <= 11) {
        value = value.replace(/(\d{2})(\d)/, '($1) $2');
        value = value.replace(/(\d{5})(\d)/, '$1-$2');
    }
    return value;
}

// Depósito
function deposit() {
    if (!sessionActive) {
        endSession();
        return;
    }
    
    const input = document.getElementById('depositAmount');
    const amount = parseFloat(input.value);
    
    if (isNaN(amount) || amount <= 0) {
        alert('Por favor, insira um valor válido para depósito!');
        return;
    }
    
    balance += amount;
    
    // Adicionar transação ao histórico
    const transaction = {
        type: 'deposit',
        amount: amount,
        date: new Date()
    };
    
    transactions.unshift(transaction);
    
    // Limitar histórico a 50 transações
    if (transactions.length > 50) {
        transactions = transactions.slice(0, 50);
    }
    
    saveData();
    updateDisplay();
    input.value = '';
    
    // Feedback visual
    showNotification('Depósito realizado com sucesso!', 'success');
}

// Saque
function withdraw() {
    if (!sessionActive) {
        endSession();
        return;
    }
    
    const input = document.getElementById('withdrawAmount');
    const amount = parseFloat(input.value);
    
    if (isNaN(amount) || amount <= 0) {
        alert('Por favor, insira um valor válido para saque!');
        return;
    }
    
    if (amount > balance) {
        alert('Saldo insuficiente!');
        return;
    }
    
    balance -= amount;
    
    // Adicionar transação ao histórico
    const transaction = {
        type: 'withdraw',
        amount: amount,
        date: new Date()
    };
    
    transactions.unshift(transaction);
    
    // Limitar histórico a 50 transações
    if (transactions.length > 50) {
        transactions = transactions.slice(0, 50);
    }
    
    saveData();
    updateDisplay();
    input.value = '';
    
    // Feedback visual
    showNotification('Saque realizado com sucesso!', 'success');
}

// Atualizar informações do destinatário selecionado
function updateRecipientInfo() {
    const select = document.getElementById('recipientAccount');
    const infoDiv = document.getElementById('recipientInfo');
    const nameSpan = document.getElementById('selectedRecipientName');
    const accountSpan = document.getElementById('selectedRecipientAccount');
    
    if (select.value) {
        const selectedAccount = JSON.parse(select.value);
        nameSpan.textContent = selectedAccount.name;
        accountSpan.textContent = selectedAccount.account;
        infoDiv.style.display = 'block';
    } else {
        infoDiv.style.display = 'none';
    }
}

// Atualizar lista de contas no select
function updateRecipientSelect() {
    loadAllAccounts();
    const select = document.getElementById('recipientAccount');
    
    // Limpar opções existentes (exceto a primeira)
    select.innerHTML = '<option value="">Selecione uma conta</option>';
    
    // Adicionar contas (exceto a atual)
    allAccounts.forEach(account => {
        const accountKey = getAccountKey(account);
        const currentKey = currentAccount ? getAccountKey(currentAccount) : '';
        
        // Não mostrar a própria conta
        if (accountKey !== currentKey) {
            const option = document.createElement('option');
            option.value = JSON.stringify(account);
            option.textContent = `${account.name} - Conta: ${account.account}`;
            select.appendChild(option);
        }
    });
}

// Abrir teclado virtual para senha
function openPasswordPad() {
    if (!sessionActive) {
        endSession();
        return;
    }
    
    const select = document.getElementById('recipientAccount');
    const amountInput = document.getElementById('transferAmount');
    
    const selectedValue = select.value;
    const amount = parseFloat(amountInput.value);
    
    // Validações
    if (!selectedValue) {
        alert('Por favor, selecione uma conta para transferir!');
        select.focus();
        return;
    }
    
    if (isNaN(amount) || amount <= 0) {
        alert('Por favor, insira um valor válido para transferência!');
        amountInput.focus();
        return;
    }
    
    if (amount > balance) {
        alert('Saldo insuficiente para realizar a transferência!');
        amountInput.focus();
        return;
    }
    
    // Verificar se tem cartão e senha
    if (!cardData || !cardPassword) {
        alert('Você precisa ter um cartão cadastrado e definir uma senha para realizar transferências!');
        return;
    }
    
    // Salvar dados da transferência
    const recipientAccount = JSON.parse(selectedValue);
    transferData = {
        recipientAccount: recipientAccount,
        amount: amount
    };
    
    // Abrir modal
    currentPassword = '';
    updatePasswordDisplay();
    document.getElementById('passwordModal').classList.add('active');
}

// Fechar teclado virtual
function closePasswordPad() {
    document.getElementById('passwordModal').classList.remove('active');
    currentPassword = '';
    transferData = null;
    updatePasswordDisplay();
}

// Adicionar dígito à senha
function addPasswordDigit(digit) {
    if (currentPassword.length < 6) {
        currentPassword += digit;
        updatePasswordDisplay();
    }
}

// Limpar senha
function clearPassword() {
    currentPassword = '';
    updatePasswordDisplay();
}

// Atualizar display da senha
function updatePasswordDisplay() {
    const dots = document.querySelectorAll('.password-dots span');
    dots.forEach((dot, index) => {
        if (index < currentPassword.length) {
            dot.classList.add('filled');
        } else {
            dot.classList.remove('filled');
        }
    });
}

// Confirmar senha e realizar transferência
function confirmPassword() {
    if (currentPassword.length !== 6) {
        alert('A senha deve ter 6 dígitos!');
        return;
    }
    
    if (currentPassword !== cardPassword) {
        alert('Senha incorreta! Tente novamente.');
        currentPassword = '';
        updatePasswordDisplay();
        return;
    }
    
    // Realizar transferência
    const { recipientAccount, amount } = transferData;
    
    // Deduzir do remetente
    balance -= amount;
    
    // Adicionar transação ao histórico do remetente
    const transaction = {
        type: 'transfer',
        amount: amount,
        recipientName: recipientAccount.name,
        recipientAccount: recipientAccount.account,
        date: new Date()
    };
    
    transactions.unshift(transaction);
    
    // Limitar histórico a 50 transações
    if (transactions.length > 50) {
        transactions = transactions.slice(0, 50);
    }
    
    saveData();
    updateDisplay();
    
    // Adicionar saldo ao destinatário
    const recipientKey = getAccountKey(recipientAccount);
    const recipientBalance = parseFloat(localStorage.getItem(`pixNeckBalance_${recipientKey}`) || '0');
    const recipientTransactions = JSON.parse(localStorage.getItem(`pixNeckTransactions_${recipientKey}`) || '[]');
    
    // Atualizar saldo do destinatário
    const newRecipientBalance = recipientBalance + amount;
    localStorage.setItem(`pixNeckBalance_${recipientKey}`, newRecipientBalance.toString());
    
    // Adicionar transação de recebimento ao histórico do destinatário
    const recipientTransaction = {
        type: 'received',
        amount: amount,
        senderName: currentAccount.name,
        senderAccount: currentAccount.account,
        date: new Date()
    };
    
    recipientTransactions.unshift(recipientTransaction);
    if (recipientTransactions.length > 50) {
        recipientTransactions.splice(50);
    }
    localStorage.setItem(`pixNeckTransactions_${recipientKey}`, JSON.stringify(recipientTransactions));
    
    // Limpar campos
    document.getElementById('recipientAccount').value = '';
    document.getElementById('recipientInfo').style.display = 'none';
    document.getElementById('transferAmount').value = '';
    
    // Fechar modal
    closePasswordPad();
    
    // Feedback visual
    showNotification(`Transferência de R$ ${formatCurrency(amount)} realizada com sucesso para ${recipientAccount.name}!`, 'success');
}

// Atualizar histórico
function updateHistory() {
    const historyElement = document.getElementById('history');
    
    if (transactions.length === 0) {
        historyElement.innerHTML = '<p class="empty-history">Nenhuma transação realizada ainda.</p>';
        return;
    }
    
    historyElement.innerHTML = transactions.map(transaction => {
        const isDeposit = transaction.type === 'deposit';
        const isTransfer = transaction.type === 'transfer';
        const isReceived = transaction.type === 'received';
        const isInvestment = transaction.type === 'investment';
        const date = new Date(transaction.date);
        const formattedDate = date.toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        let typeIcon = '';
        let typeText = '';
        if (isDeposit) {
            typeIcon = '💰';
            typeText = 'Depósito';
        } else if (isTransfer) {
            typeIcon = '💳';
            typeText = 'Transferência Enviada';
        } else if (isReceived) {
            typeIcon = '📥';
            typeText = 'Transferência Recebida';
        } else if (isInvestment) {
            typeIcon = '📈';
            typeText = 'Investimento';
        } else {
            typeIcon = '💸';
            typeText = 'Saque';
        }
        
        return `
            <div class="history-item ${transaction.type}">
                <div class="history-info">
                    <div class="history-type">
                        ${typeIcon} ${typeText}
                        ${isTransfer ? `<div class="history-recipient">Para: ${transaction.recipientName} (${transaction.recipientAccount})</div>` : ''}
                        ${isReceived ? `<div class="history-recipient">De: ${transaction.senderName} (${transaction.senderAccount})</div>` : ''}
                        ${isInvestment ? `<div class="history-recipient">${transaction.assetName} (${transaction.assetCode})</div>` : ''}
                    </div>
                    <div class="history-date">${formattedDate}</div>
                </div>
                <div class="history-amount ${(isDeposit || isReceived) ? 'positive' : 'negative'}">
                    ${(isDeposit || isReceived) ? '+' : '-'} R$ ${formatCurrency(transaction.amount)}
                </div>
            </div>
        `;
    }).join('');
}

// Gerar número de cartão aleatório
function generateCardNumber() {
    let number = '';
    for (let i = 0; i < 16; i++) {
        number += Math.floor(Math.random() * 10);
        if ((i + 1) % 4 === 0 && i < 15) {
            number += ' ';
        }
    }
    return number;
}

// Gerar CVV aleatório
function generateCVV() {
    return String(Math.floor(Math.random() * 900) + 100);
}

// Gerar data de validade (3 anos a partir de hoje)
function generateExpiry() {
    const date = new Date();
    date.setFullYear(date.getFullYear() + 3);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = String(date.getFullYear()).slice(-2);
    return `${month}/${year}`;
}

// Atualizar visualização do cartão
function updateCardView() {
    if (!cardData) {
        document.getElementById('cardNumber').textContent = '•••• •••• •••• ••••';
        document.getElementById('cardName').textContent = 'SEU NOME';
        document.getElementById('cardExpiry').textContent = 'MM/AA';
        document.getElementById('cardNumberText').textContent = 'Cartão não solicitado';
        document.getElementById('cardNameText').textContent = '-';
        document.getElementById('cardExpiryText').textContent = '-';
        document.getElementById('cardCvvText').textContent = '-';
        document.getElementById('cardStatus').textContent = 'Sem cartão';
        document.getElementById('cardStatus').style.background = '#666';
        return;
    }
    
    document.getElementById('cardNumber').textContent = cardData.number;
    document.getElementById('cardName').textContent = cardData.name.toUpperCase();
    document.getElementById('cardExpiry').textContent = cardData.expiry;
    document.getElementById('cardNumberText').textContent = cardData.number;
    document.getElementById('cardNameText').textContent = cardData.name;
    document.getElementById('cardExpiryText').textContent = cardData.expiry;
    document.getElementById('cardCvvText').textContent = '•••';
    document.getElementById('cardStatus').textContent = 'Ativo';
    document.getElementById('cardStatus').style.background = 'var(--xp-orange)';
}

// Revelar número do cartão
function revealCardNumber() {
    if (!cardData) return;
    
    const element = document.getElementById('cardNumberText');
    const icon = document.getElementById('revealIcon');
    
    if (element.textContent === cardData.number) {
        element.textContent = '•••• •••• •••• ••••';
        icon.textContent = '👁️';
    } else {
        element.textContent = cardData.number;
        icon.textContent = '👁️‍🗨️';
    }
}

// Revelar CVV
function revealCvv() {
    if (!cardData) return;
    
    const element = document.getElementById('cardCvvText');
    const icon = document.getElementById('revealCvvIcon');
    
    if (element.textContent === cardData.cvv) {
        element.textContent = '•••';
        icon.textContent = '👁️';
    } else {
        element.textContent = cardData.cvv;
        icon.textContent = '👁️‍🗨️';
    }
}

// Solicitar cartão
function requestCard(event) {
    event.preventDefault();
    
    const name = document.getElementById('requestName').value.trim();
    const cpf = document.getElementById('requestCpf').value.trim();
    const email = document.getElementById('requestEmail').value.trim();
    const phone = document.getElementById('requestPhone').value.trim();
    const address = document.getElementById('requestAddress').value.trim();
    
    // Validar se já tem cartão
    if (cardData) {
        if (!confirm('Você já possui um cartão. Deseja solicitar um novo? O cartão atual será cancelado.')) {
            return;
        }
    }
    
    // Gerar dados do cartão
    const cardNumber = generateCardNumber();
    const cvv = generateCVV();
    const expiry = generateExpiry();
    
    // Criar senha (se não existir)
    if (!cardPassword) {
        const password = prompt('Defina uma senha de 6 dígitos para seu cartão:');
        if (!password || password.length !== 6 || !/^\d{6}$/.test(password)) {
            alert('A senha deve ter exatamente 6 dígitos numéricos!');
            return;
        }
        cardPassword = password;
    }
    
    // Salvar dados do cartão
    cardData = {
        name,
        cpf,
        email,
        phone,
        address,
        number: cardNumber,
        cvv: cvv,
        expiry: expiry,
        status: 'active',
        requestDate: new Date()
    };
    
    saveData();
    updateCardView();
    
    // Limpar formulário
    document.getElementById('requestCardForm').reset();
    
    // Mostrar sucesso
    showNotification('Cartão solicitado com sucesso!', 'success');
    
    // Ir para página do cartão
    setTimeout(() => {
        showView('card');
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.textContent === 'Meu Cartão') {
                btn.classList.add('active');
            }
        });
    }, 1500);
}

// Mostrar notificação
function showNotification(message, type) {
    // Criar elemento de notificação
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#4caf50' : '#f44336'};
        color: white;
        padding: 15px 25px;
        border-radius: 10px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        z-index: 2000;
        animation: slideInRight 0.3s ease;
        font-weight: 600;
    `;
    
    document.body.appendChild(notification);
    
    // Remover após 3 segundos
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            if (document.body.contains(notification)) {
            document.body.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// ========== SISTEMA DE LOGIN E SESSÃO ==========

// Verificar se é conta admin
function isAdminAccount(name, account, password) {
    return name.toLowerCase() === 'admin' && 
           account.toLowerCase() === 'admin' && 
           password.toLowerCase() === 'admin';
}

// Login
function login(event) {
    event.preventDefault();
    
    const name = document.getElementById('loginName').value.trim();
    const account = document.getElementById('loginAccount').value.trim();
    const password = document.getElementById('loginPassword').value.trim();
    
    // Validações
    if (!name) {
        alert('Por favor, digite seu nome!');
        return;
    }
    
    if (!account) {
        alert('Por favor, digite o número da conta!');
        return;
    }
    
    if (!password) {
        alert('Por favor, digite sua senha!');
        return;
    }
    
    // Verificar se é conta admin
    if (isAdminAccount(name, account, password)) {
        currentAccount = { name: 'admin', account: 'admin', password: 'admin' };
        currentUserName = 'Admin';
        balance = 0;
        transactions = [];
        cardData = null;
        cardPassword = '';
        investments = [];
        startSession();
        showMainSystem();
        updateWelcomeMessage();
        showAdminPanel();
        showNotification('Acesso administrativo concedido!', 'success');
        return;
    }
    
    // Verificar se conta já existe
    const accountExists = checkAccountExists(name, account, password);
    const accountInfo = getAccountData(name, account, password);
    
    if (accountExists) {
        // Conta existe - restaurar dados
        currentAccount = accountInfo.data;
        currentUserName = name;
        loadData(accountInfo.key);
        showNotification(`Bem-vindo de volta, ${name}! Seus dados foram restaurados.`, 'success');
    } else {
        // Nova conta - zerar saldo
        currentAccount = accountInfo.data;
        currentUserName = name;
        balance = 0;
        transactions = [];
        cardData = null;
        cardPassword = '';
        investments = [];
        saveData(); // Salvar conta vazia
        updateDisplay(); // Atualizar exibição
        updateCardView(); // Atualizar visualização do cartão
        updateInvestmentsView(); // Atualizar investimentos
        showNotification(`Olá, ${name}! Sua conta foi criada. Saldo inicial: R$ 0,00`, 'success');
    }
    
    startSession();
    showMainSystem();
    updateWelcomeMessage();
    updateRecipientSelect(); // Atualizar lista de contas para transferência
}

// Verificar se conta existe
function checkAccountExists(name, account, password) {
    const accountKey = getAccountKey({ name, account, password });
    const savedBalance = localStorage.getItem(`pixNeckBalance_${accountKey}`);
    return savedBalance !== null;
}

// Mostrar sistema principal
function showMainSystem() {
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('main-system').style.display = 'block';
}

// Atualizar mensagem de boas-vindas
function updateWelcomeMessage() {
    const welcomeElement = document.getElementById('welcomeMessage');
    const subtitleElement = document.getElementById('welcomeSubtitle');
    
    if (welcomeElement && currentUserName) {
        const hour = new Date().getHours();
        let greeting = '';
        
        if (hour < 12) {
            greeting = `Bom dia, ${currentUserName}!`;
        } else if (hour < 18) {
            greeting = `Boa tarde, ${currentUserName}!`;
        } else {
            greeting = `Boa noite, ${currentUserName}!`;
        }
        
        welcomeElement.textContent = greeting;
        
        if (isAdminAccount(currentAccount?.name, currentAccount?.account, currentAccount?.password)) {
            subtitleElement.textContent = 'Painel Administrativo - Gerencie o sistema';
        } else {
            subtitleElement.textContent = 'Gerencie suas finanças de forma simples e segura';
        }
    }
}

// Mostrar painel administrativo
function showAdminPanel() {
    // Adicionar botão admin na navbar se não existir
    const navMenu = document.querySelector('.nav-menu');
    if (navMenu && !document.getElementById('adminBtn')) {
        const adminBtn = document.createElement('button');
        adminBtn.id = 'adminBtn';
        adminBtn.className = 'nav-btn';
        adminBtn.textContent = '⚙️ Admin';
        adminBtn.style.background = 'rgba(244, 67, 54, 0.2)';
        adminBtn.style.borderColor = 'rgba(244, 67, 54, 0.3)';
        adminBtn.style.color = '#f44336';
        adminBtn.onclick = function() { showView('admin', this); };
        
        // Inserir antes do botão de logout
        const logoutBtn = document.querySelector('.btn-logout');
        if (logoutBtn) {
            navMenu.insertBefore(adminBtn, logoutBtn);
        } else {
            navMenu.appendChild(adminBtn);
        }
    }
    
    // Mostrar view admin
    const adminBtn = document.getElementById('adminBtn');
    if (adminBtn) {
        showView('admin', adminBtn);
    }
}

// Limpar todos os dados do banco
function clearAllBankData() {
    if (!confirm('⚠️ ATENÇÃO: Esta ação irá APAGAR TODOS os dados do banco!\n\nTodas as contas, saldos, transações, cartões e investimentos serão permanentemente deletados.\n\nDeseja continuar?')) {
        return;
    }
    
    if (!confirm('⚠️ CONFIRMAÇÃO FINAL:\n\nVocê tem CERTEZA que deseja apagar TODOS os dados?\n\nEsta ação NÃO pode ser desfeita!')) {
        return;
    }
    
    // Limpar todos os itens do localStorage relacionados ao Pix Neck
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('pixNeck')) {
            keysToRemove.push(key);
        }
    }
    
    keysToRemove.forEach(key => localStorage.removeItem(key));
    
    // Limpar variáveis atuais
    balance = 0;
    transactions = [];
    cardData = null;
    cardPassword = '';
    investments = [];
    allAccounts = [];
    currentAccount = null;
    currentUserName = '';
    
    // Atualizar exibição
    updateDisplay();
    updateCardView();
    updateInvestmentsView();
    renderAccountsList();
    
    showNotification('✅ Todos os dados do banco foram apagados com sucesso!', 'success');
    
    // Encerrar sessão e voltar para login
    setTimeout(() => {
        endSession();
    }, 2000);
}

// Iniciar sessão
function startSession() {
    sessionActive = true;
    sessionTimeLeft = SESSION_DURATION;
    sessionWarningShown = false;
    
    // Salvar timestamp da sessão e conta atual
    localStorage.setItem('sessionStart', Date.now().toString());
    if (currentAccount) {
        localStorage.setItem('currentAccount', JSON.stringify(currentAccount));
    }
    
    // Iniciar timer
    updateSessionTimer();
    sessionTimer = setInterval(updateSessionTimer, 1000);
}

// Atualizar timer de sessão
function updateSessionTimer() {
    if (!sessionActive) return;
    
    const minutes = Math.floor(sessionTimeLeft / 60);
    const seconds = sessionTimeLeft % 60;
    
    const timerElement = document.getElementById('sessionTimer');
    if (timerElement) {
        timerElement.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        
        // Mudar cor quando estiver próximo de expirar
        const timerContainer = timerElement.closest('.session-timer');
        if (sessionTimeLeft <= WARNING_TIME) {
            timerContainer.classList.add('warning');
            
            // Mostrar aviso quando restar 1 minuto
            if (sessionTimeLeft === WARNING_TIME && !sessionWarningShown) {
                showSessionWarning();
                sessionWarningShown = true;
            }
            
            // Atualizar tempo no aviso se modal estiver aberto
            if (sessionWarningShown) {
                updateWarningTime();
            }
        } else {
            timerContainer.classList.remove('warning');
        }
    }
    
    sessionTimeLeft--;
    
    // Sessão expirada
    if (sessionTimeLeft < 0) {
        endSession();
    }
}

// Mostrar aviso de expiração
function showSessionWarning() {
    const modal = document.getElementById('sessionWarningModal');
    if (modal) {
        modal.classList.add('active');
        updateWarningTime();
    }
}

// Atualizar tempo no aviso
function updateWarningTime() {
    const warningElement = document.getElementById('warningTime');
    if (warningElement && sessionTimeLeft > 0) {
        const minutes = Math.floor(sessionTimeLeft / 60);
        const seconds = sessionTimeLeft % 60;
        if (minutes > 0) {
            warningElement.textContent = `${minutes} minuto${minutes > 1 ? 's' : ''}`;
        } else {
            warningElement.textContent = `${seconds} segundo${seconds > 1 ? 's' : ''}`;
        }
    }
}

// Estender sessão
function extendSession() {
    sessionTimeLeft = SESSION_DURATION;
    sessionWarningShown = false;
    document.getElementById('sessionWarningModal').classList.remove('active');
    
    const timerContainer = document.querySelector('.session-timer');
    if (timerContainer) {
        timerContainer.classList.remove('warning');
    }
    
    showNotification('Sessão estendida por mais 8 minutos', 'success');
}

// Encerrar sessão
function logout() {
    if (confirm('Deseja realmente encerrar a sessão?')) {
        endSession();
    }
}

// Finalizar sessão
function endSession() {
    // Salvar dados antes de encerrar
    if (currentAccount && !isAdminAccount(currentAccount.name, currentAccount.account, currentAccount.password)) {
        saveData();
    }
    
    sessionActive = false;
    sessionTimeLeft = 0;
    sessionWarningShown = false;
    
    if (sessionTimer) {
        clearInterval(sessionTimer);
        sessionTimer = null;
    }
    
    // Fechar modais
    document.getElementById('sessionWarningModal').classList.remove('active');
    document.getElementById('passwordModal').classList.remove('active');
    document.getElementById('investModal').classList.remove('active');
    
    // Remover botão admin se existir
    const adminBtn = document.getElementById('adminBtn');
    if (adminBtn) {
        adminBtn.remove();
    }
    
    // Voltar para tela de login
    document.getElementById('main-system').style.display = 'none';
    document.getElementById('login-screen').classList.remove('hidden');
    
    // Limpar formulário de login
    document.getElementById('loginForm').reset();
    
    // Limpar dados da sessão
    localStorage.removeItem('sessionStart');
    localStorage.removeItem('currentAccount');
    
    // Limpar variáveis
    currentAccount = null;
    currentUserName = '';
    
    showNotification('Sessão encerrada com sucesso', 'success');
}

// Verificar se há sessão ativa ao carregar
function checkSession() {
    const sessionStart = localStorage.getItem('sessionStart');
    const savedAccount = localStorage.getItem('currentAccount');
    
    if (sessionStart && savedAccount) {
        const startTime = parseInt(sessionStart);
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        const remaining = SESSION_DURATION - elapsed;
        
        if (remaining > 0) {
            try {
                currentAccount = JSON.parse(savedAccount);
                currentUserName = currentAccount.name;
                const accountInfo = getAccountData(currentAccount.name, currentAccount.account, currentAccount.password);
                loadData(accountInfo.key);
                sessionTimeLeft = remaining;
                startSession();
                showMainSystem();
                updateWelcomeMessage();
            } catch (e) {
                // Erro ao restaurar, voltar para login
                localStorage.removeItem('sessionStart');
                localStorage.removeItem('currentAccount');
            }
        } else {
            localStorage.removeItem('sessionStart');
            localStorage.removeItem('currentAccount');
        }
    }
}

// Renderizar lista de contas cadastradas
function renderAccountsList() {
    loadAllAccounts();
    const container = document.getElementById('accountsList');
    const totalElement = document.getElementById('totalAccounts');
    
    if (!container) return;
    
    totalElement.textContent = allAccounts.length;
    
    if (allAccounts.length === 0) {
        container.innerHTML = '<p class="empty-history">Nenhuma conta cadastrada ainda.</p>';
        return;
    }
    
    container.innerHTML = allAccounts.map(account => {
        const accountKey = getAccountKey(account);
        const accountBalance = parseFloat(localStorage.getItem(`pixNeckBalance_${accountKey}`) || '0');
        const accountTransactions = JSON.parse(localStorage.getItem(`pixNeckTransactions_${accountKey}`) || '[]');
        const isCurrentAccount = currentAccount && getAccountKey(currentAccount) === accountKey;
        
        return `
            <div class="account-item ${isCurrentAccount ? 'current-account' : ''}">
                <div class="account-item-info">
                    <div class="account-item-name">
                        ${account.name} ${isCurrentAccount ? '<span style="color: var(--xp-orange);">(Você)</span>' : ''}
                    </div>
                    <div class="account-item-details">
                        <div class="account-item-detail">
                            <span class="account-item-detail-label">Conta</span>
                            <span class="account-item-detail-value">${account.account}</span>
                        </div>
                        <div class="account-item-detail">
                            <span class="account-item-detail-label">Transações</span>
                            <span class="account-item-detail-value">${accountTransactions.length}</span>
                        </div>
                    </div>
                </div>
                <div class="account-item-balance">
                    <div class="account-balance-value">R$ ${formatCurrency(accountBalance)}</div>
                    <div class="account-balance-label">Saldo</div>
                </div>
            </div>
        `;
    }).join('');
}

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    loadAllAccounts(); // Carregar lista de contas
    checkSession();
    
    // Formatar CPF
    const cpfInput = document.getElementById('requestCpf');
    if (cpfInput) {
        cpfInput.addEventListener('input', function(e) {
            e.target.value = formatCPF(e.target.value);
        });
    }
    
    // Formatar telefone
    const phoneInput = document.getElementById('requestPhone');
    if (phoneInput) {
        phoneInput.addEventListener('input', function(e) {
            e.target.value = formatPhone(e.target.value);
        });
}

// Permitir Enter nos inputs
    const depositInput = document.getElementById('depositAmount');
    if (depositInput) {
        depositInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        deposit();
    }
});
    }

    const withdrawInput = document.getElementById('withdrawAmount');
    if (withdrawInput) {
        withdrawInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        withdraw();
    }
});
    }
    
    // Fechar modal ao clicar fora
    const modal = document.getElementById('passwordModal');
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closePasswordPad();
            }
        });
    }
    
    // Input de investimento
    const investAmountInput = document.getElementById('investAmount');
    if (investAmountInput) {
        investAmountInput.addEventListener('input', updateInvestPreview);
    }
    
    // Fechar modal de investimento ao clicar fora
    const investModal = document.getElementById('investModal');
    if (investModal) {
        investModal.addEventListener('click', function(e) {
            if (e.target === investModal) {
                closeInvestModal();
            }
        });
    }
});

// ========== FUNÇÕES DE INVESTIMENTOS ==========

// Atualizar view de investimentos
function updateInvestmentsView() {
    updateInvestmentsSummary();
    renderRecommendations();
    renderAssets();
    renderMyInvestments();
}

// Atualizar resumo de investimentos
function updateInvestmentsSummary() {
    let totalInvested = 0;
    let currentValue = 0;
    
    investments.forEach(inv => {
        const asset = availableAssets.find(a => a.id === inv.assetId);
        if (asset) {
            totalInvested += inv.amount;
            const quantity = inv.amount / inv.price;
            currentValue += quantity * asset.price;
        }
    });
    
    const profit = currentValue - totalInvested;
    const profitability = totalInvested > 0 ? ((profit / totalInvested) * 100) : 0;
    
    document.getElementById('totalInvested').textContent = formatCurrency(totalInvested);
    document.getElementById('currentValue').textContent = formatCurrency(currentValue);
    
    const profitabilityElement = document.getElementById('profitability');
    profitabilityElement.textContent = `${profitability >= 0 ? '+' : ''}${formatCurrency(profitability)}%`;
    profitabilityElement.className = `summary-value ${profitability >= 0 ? 'positive' : 'negative'}`;
}

// Renderizar recomendações
function renderRecommendations() {
    const recommendations = [
        {
            title: 'PETR4 - Alta Recomendação',
            description: 'Petrobras apresenta forte tendência de alta com boas perspectivas para o setor de energia.',
            badge: 'hot',
            badgeText: '🔥 Quente',
            metrics: {
                'Rentabilidade 12m': '+28.5%',
                'Risco': 'Médio',
                'Dividend Yield': '8.2%'
            }
        },
        {
            title: 'CDB 120% CDI - Seguro e Rentável',
            description: 'Investimento de renda fixa com boa rentabilidade e segurança para seu perfil conservador.',
            badge: 'good',
            badgeText: '✅ Recomendado',
            metrics: {
                'Rentabilidade': '120% CDI',
                'Risco': 'Baixo',
                'Liquidez': 'D+1'
            }
        },
        {
            title: 'ITUB4 - Oportunidade',
            description: 'Itaú apresenta boa valorização e histórico sólido de dividendos.',
            badge: 'new',
            badgeText: '🆕 Nova',
            metrics: {
                'Rentabilidade 12m': '+15.3%',
                'Risco': 'Médio',
                'Dividend Yield': '6.8%'
            }
        }
    ];
    
    const container = document.getElementById('recommendationsList');
    container.innerHTML = recommendations.map(rec => `
        <div class="recommendation-item">
            <div class="recommendation-header">
                <div>
                    <div class="recommendation-title">${rec.title}</div>
                    <div class="recommendation-description">${rec.description}</div>
                </div>
                <span class="recommendation-badge ${rec.badge}">${rec.badgeText}</span>
            </div>
            <div class="recommendation-metrics">
                ${Object.entries(rec.metrics).map(([key, value]) => `
                    <div class="recommendation-metric">
                        <span class="recommendation-metric-label">${key}</span>
                        <span class="recommendation-metric-value">${value}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}

// Renderizar ativos
function renderAssets() {
    const container = document.getElementById('assetsGrid');
    container.innerHTML = availableAssets.map(asset => {
        const variationClass = asset.variation >= 0 ? 'positive' : 'negative';
        const variationSign = asset.variation >= 0 ? '+' : '';
        
        return `
            <div class="asset-card" onclick="openInvestModal('${asset.id}')">
                <div class="asset-header">
                    <div class="asset-info">
                        <div class="asset-name">${asset.name}</div>
                        <div class="asset-code">${asset.code}</div>
                    </div>
                    <div class="asset-price">
                        <div class="asset-price-value">R$ ${formatCurrency(asset.price)}</div>
                        <span class="asset-variation ${variationClass}">
                            ${variationSign}${formatCurrency(asset.variation)}%
                        </span>
                    </div>
                </div>
                <div class="asset-chart-container">
                    <canvas class="asset-chart" id="chart-${asset.id}"></canvas>
                </div>
                <div class="asset-footer">
                    <span class="asset-type">${asset.type}</span>
                    <button class="btn-invest" onclick="event.stopPropagation(); openInvestModal('${asset.id}')">
                        Investir
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    // Criar gráficos
    availableAssets.forEach(asset => {
        setTimeout(() => createAssetChart(asset), 100);
    });
}

// Criar gráfico do ativo
function createAssetChart(asset) {
    const canvas = document.getElementById(`chart-${asset.id}`);
    if (!canvas) return;
    
    // Destruir gráfico existente se houver
    if (assetCharts[asset.id]) {
        assetCharts[asset.id].destroy();
    }
    
    const ctx = canvas.getContext('2d');
    const isPositive = asset.variation >= 0;
    
    assetCharts[asset.id] = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['', '', '', '', '', ''],
            datasets: [{
                label: asset.code,
                data: asset.history,
                borderColor: isPositive ? '#4caf50' : '#f44336',
                backgroundColor: isPositive ? 'rgba(76, 175, 80, 0.1)' : 'rgba(244, 67, 54, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointRadius: 0,
                pointHoverRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    enabled: false
                }
            },
            scales: {
                x: {
                    display: false
                },
                y: {
                    display: false
                }
            },
            interaction: {
                intersect: false
            }
        }
    });
}

// Abrir modal de investimento
function openInvestModal(assetId) {
    const asset = availableAssets.find(a => a.id === assetId);
    if (!asset) return;
    
    currentInvestAsset = asset;
    
    document.getElementById('investModalTitle').textContent = `Investir em ${asset.name} (${asset.code})`;
    document.getElementById('investUnitPrice').textContent = `R$ ${formatCurrency(asset.price)}`;
    
    const variationElement = document.getElementById('investVariation');
    const variationClass = asset.variation >= 0 ? 'positive' : 'negative';
    variationElement.textContent = `${asset.variation >= 0 ? '+' : ''}${formatCurrency(asset.variation)}%`;
    variationElement.className = `invest-info-value ${variationClass}`;
    
    document.getElementById('investAmount').value = '';
    updateInvestPreview();
    
    document.getElementById('investModal').classList.add('active');
}

// Fechar modal de investimento
function closeInvestModal() {
    document.getElementById('investModal').classList.remove('active');
    currentInvestAsset = null;
    document.getElementById('investAmount').value = '';
}

// Atualizar preview do investimento
function updateInvestPreview() {
    if (!currentInvestAsset) return;
    
    const amount = parseFloat(document.getElementById('investAmount').value) || 0;
    const quantity = amount > 0 ? (amount / currentInvestAsset.price) : 0;
    
    document.getElementById('investQuantity').textContent = quantity.toFixed(4);
    document.getElementById('investTotal').textContent = formatCurrency(amount);
}

// Confirmar investimento
function confirmInvestment() {
    if (!sessionActive) {
        endSession();
        return;
    }
    
    if (!currentInvestAsset) return;
    
    const amount = parseFloat(document.getElementById('investAmount').value);
    
    if (isNaN(amount) || amount <= 0) {
        alert('Por favor, insira um valor válido para investir!');
        return;
    }
    
    if (amount > balance) {
        alert('Saldo insuficiente para realizar o investimento!');
        return;
    }
    
    if (amount < 10) {
        alert('O valor mínimo para investir é R$ 10,00!');
        return;
    }
    
    // Realizar investimento
    balance -= amount;
    
    // Verificar se já tem investimento neste ativo
    const existingInvestment = investments.find(inv => inv.assetId === currentInvestAsset.id);
    
    if (existingInvestment) {
        // Atualizar investimento existente
        const totalAmount = existingInvestment.amount + amount;
        const totalQuantity = (existingInvestment.amount / existingInvestment.price) + (amount / currentInvestAsset.price);
        existingInvestment.amount = totalAmount;
        existingInvestment.price = totalAmount / totalQuantity;
        existingInvestment.quantity = totalQuantity;
        existingInvestment.lastUpdate = new Date();
    } else {
        // Criar novo investimento
        const quantity = amount / currentInvestAsset.price;
        investments.push({
            assetId: currentInvestAsset.id,
            assetName: currentInvestAsset.name,
            assetCode: currentInvestAsset.code,
            amount: amount,
            price: currentInvestAsset.price,
            quantity: quantity,
            date: new Date(),
            lastUpdate: new Date()
        });
    }
    
    // Adicionar transação
    const transaction = {
        type: 'investment',
        amount: amount,
        assetName: currentInvestAsset.name,
        assetCode: currentInvestAsset.code,
        date: new Date()
    };
    
    transactions.unshift(transaction);
    
    if (transactions.length > 50) {
        transactions = transactions.slice(0, 50);
    }
    
    saveData();
    updateDisplay();
    updateInvestmentsView();
    closeInvestModal();
    
    showNotification(`Investimento de R$ ${formatCurrency(amount)} em ${currentInvestAsset.name} realizado com sucesso!`, 'success');
}

// Renderizar meus investimentos
function renderMyInvestments() {
    const container = document.getElementById('myInvestmentsList');
    
    if (investments.length === 0) {
        container.innerHTML = '<p class="empty-history">Você ainda não possui investimentos.</p>';
        return;
    }
    
    container.innerHTML = investments.map(inv => {
        const asset = availableAssets.find(a => a.id === inv.assetId);
        if (!asset) return '';
        
        const currentValue = inv.quantity * asset.price;
        const profit = currentValue - inv.amount;
        const profitPercent = ((profit / inv.amount) * 100);
        const profitClass = profit >= 0 ? 'positive' : 'negative';
        const profitSign = profit >= 0 ? '+' : '';
        
        return `
            <div class="investment-item">
                <div class="investment-info">
                    <div class="investment-name">${inv.assetName} (${inv.assetCode})</div>
                    <div class="investment-details">
                        ${inv.quantity.toFixed(4)} unidades • Comprado por R$ ${formatCurrency(inv.price)}
                    </div>
                </div>
                <div class="investment-value">
                    <div class="investment-amount">R$ ${formatCurrency(currentValue)}</div>
                    <div class="investment-profit ${profitClass}">
                        ${profitSign}R$ ${formatCurrency(Math.abs(profit))} (${profitSign}${formatCurrency(Math.abs(profitPercent))}%)
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

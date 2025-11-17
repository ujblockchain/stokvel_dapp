document.addEventListener("DOMContentLoaded", () => {
  const connectWalletBtn = document.getElementById("connectWalletBtn");
  const userAddressP = document.getElementById("userAddress");
  const joinSection = document.getElementById("joinSection");
  const memberDashboard = document.getElementById("memberDashboard");
  const creatorAddressSpan = document.getElementById("creatorAddress");
  const totalMembersSpan = document.getElementById("totalMembers");
  const idStringInput = document.getElementById("idString");
  const applyBtn = document.getElementById("applyBtn");
  const applyStatusP = document.getElementById("applyStatus");
  const activateBtn = document.getElementById("activateBtn");
  const activateStatusP = document.getElementById("activateStatus");
  const memberStatusSpan = document.getElementById("memberStatus");
  const totalSavingsSpan = document.getElementById("totalSavings");
  const availableSavingsSpan = document.getElementById("availableSavings");
  const amountLentOutSpan = document.getElementById("amountLentOut");
  const amountLockedCollateralSpan = document.getElementById(
    "amountLockedCollateral"
  );
  const depositAmountInput = document.getElementById("depositAmount");
  const depositBtn = document.getElementById("depositBtn");
  const depositStatusP = document.getElementById("depositStatus");
  const withdrawAmountInput = document.getElementById("withdrawAmount");
  const withdrawBtn = document.getElementById("withdrawBtn");
  const withdrawStatusP = document.getElementById("withdrawStatus");
  const loanAmountInput = document.getElementById("loanAmount");
  const requestLoanBtn = document.getElementById("requestLoanBtn");
  const loanRequestStatusP = document.getElementById("loanRequestStatus");
  const loansListDiv = document.getElementById("loansList");
  const applicantAddressInput = document.getElementById("applicantAddress");
  const checkApplicantBtn = document.getElementById("checkApplicantBtn");
  const voteCardDiv = document.getElementById("voteCard");
  const myLoansListDiv = document.getElementById("myLoansList");
  const loanModal = document.getElementById("loanModal");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const modalBody = document.getElementById("modalBody");
  const getInsightBtn = document.getElementById("getInsightBtn");
  const geminiInsightCard = document.getElementById("geminiInsightCard");
  const maxFundAmountInput = document.getElementById("maxFundAmount");
  const minSavingsBalanceInput = document.getElementById("minSavingsBalance");
  const autoFundToggle = document.getElementById("autoFundToggle");
  const saveAutoFundBtn = document.getElementById("saveAutoFundBtn");
  const autoFundStatusP = document.getElementById("autoFundStatus");
  const closeAccountBtn = document.getElementById("closeAccountBtn");
  const closeAccountStatusP = document.getElementById("closeAccountStatus");

  let provider,
    signer,
    contract,
    contractInfo,
    userAccount = null;
  const socket = io();

  socket.on("connect", () =>
    console.log("Connected to real-time notification server!")
  );
  socket.on("new_notification", (data) => {
    console.log("Received notification:", data.message);
    let style = { background: "linear-gradient(to right, #5842ed, #9b5de5)" };
    if (data.type === "alert") {
      style.background = "linear-gradient(to right, #dc3545, #ff7e5f)";
    }
    Toastify({
      text: data.message,
      duration: 10000,
      gravity: "top",
      position: "right",
      stopOnFocus: true,
      style: style,
    }).showToast();
  });

  function hasRoninWallet() {
    return (
      typeof window.ronin !== "undefined" &&
      typeof window.ronin.provider !== "undefined"
    );
  }

  function getRoninProvider() {
    if (!hasRoninWallet()) return null;
    return window.ronin.provider;
  }

  async function init() {
    await fetchContractInfo();
    await fetchClubInfo();
    const roninProvider = getRoninProvider();
    if (roninProvider) {
      try {
        const accounts = await roninProvider.request({
          method: "eth_accounts",
        });
        if (accounts.length > 0) handleAccountsChanged(accounts);
        roninProvider.on("accountsChanged", handleAccountsChanged);
      } catch (error) {
        console.error("Error initializing Ronin provider:", error);
      }
    } else {
      console.warn("Ronin Wallet not detected. Please install the extension.");
    }
  }

  async function fetchContractInfo() {
    try {
      const response = await fetch("/api/contract-info");
      contractInfo = await response.json();
      console.log("Contract Info Loaded");
    } catch (error) {
      console.error("Could not fetch contract info:", error);
    }
  }

  function setupEthers() {
    const roninProvider = getRoninProvider();
    if (!roninProvider) throw new Error("Ronin provider not available.");
    provider = new ethers.providers.Web3Provider(roninProvider);
    signer = provider.getSigner();
    contract = new ethers.Contract(
      contractInfo.address,
      contractInfo.abi,
      signer
    );
    console.log("Ethers.js setup complete.");
  }

  async function connectWallet() {
    const roninProvider = getRoninProvider();
    if (!roninProvider) {
      alert(
        "Ronin Wallet not detected. Please install the Ronin Wallet browser extension."
      );
      return;
    }
    try {
      const accounts = await roninProvider.request({
        method: "eth_requestAccounts",
      });
      handleAccountsChanged(accounts);
    } catch (error) {
      if (error.code === 4001) {
        console.error("User denied account access:", error);
      } else {
        console.error("Wallet connection error:", error);
      }
    }
  }

  function handleAccountsChanged(accounts) {
    if (accounts.length === 0) {
      userAccount = null;
      provider = null;
      signer = null;
      contract = null;
      resetUI();
      console.log("User disconnected or locked wallet.");
    } else {
      userAccount = accounts[0];
      console.log("Account changed/connected:", userAccount);
      if (contractInfo) {
        setupEthers();
        updateUIForConnectedState();
        fetchMemberInfo(userAccount);
      } else {
        console.error("Cannot proceed: Contract info is not available.");
      }
    }
  }

  function resetUI() {
    joinSection.classList.add("hidden");
    memberDashboard.classList.add("hidden");
    userAddressP.textContent = "Status: Not Connected";
    connectWalletBtn.textContent = "Connect Wallet";
    connectWalletBtn.disabled = false;
  }

  function updateUIForConnectedState() {
    const shortAddress = `${userAccount.substring(
      0,
      6
    )}...${userAccount.substring(userAccount.length - 4)}`;
    userAddressP.textContent = `Connected: ${shortAddress}`;
    connectWalletBtn.textContent = "Connected";
    connectWalletBtn.disabled = true;
  }

  async function fetchMemberInfo(address) {
    try {
      const response = await fetch(`/api/member-info/${address}`);
      const result = await response.json();
      if (result.success) {
        const data = result.data;
        if (data.isActive) {
          joinSection.classList.add("hidden");
          memberDashboard.classList.remove("hidden");
          memberStatusSpan.textContent = "Active Member";
          totalSavingsSpan.textContent = parseFloat(data.totalSavings).toFixed(
            4
          );
          availableSavingsSpan.textContent = parseFloat(
            data.availableSavings
          ).toFixed(4);
          amountLentOutSpan.textContent = parseFloat(
            data.amountLentOut
          ).toFixed(4);
          amountLockedCollateralSpan.textContent = parseFloat(
            data.amountLockedCollateral
          ).toFixed(4);
          fetchOpenLoans();
          fetchMyLoans(address);
          fetchAutoFundSettings(address);
        } else {
          joinSection.classList.remove("hidden");
          memberDashboard.classList.add("hidden");
          checkIfApproved(address);
        }
      } else {
        console.error("API Error fetching member info:", result.error);
        joinSection.classList.remove("hidden");
        memberDashboard.classList.add("hidden");
        applyStatusP.textContent =
          "Error: Could not retrieve your membership status from the server.";
      }
    } catch (error) {
      console.error("Error fetching member info:", error);
    }
  }

  async function checkIfApproved(address) {
    try {
      const response = await fetch(
        `/api/applicant-status/${address}/${userAccount}`
      );

      const result = await response.json();

      if (result.success && result.data.isApproved) {
        activateBtn.disabled = false;
        activateStatusP.textContent =
          "You are approved! You can now activate your membership.";
      } else {
        activateBtn.disabled = true;
        activateStatusP.textContent = "Your application is not yet approved.";
      }
    } catch (error) {
      console.error("Error checking approval status:", error);
      activateStatusP.textContent = "Could not check approval status.";
    }
  }

  async function fetchClubInfo() {
    try {
      const response = await fetch("/api/club-info");
      const data = await response.json();
      if (data.success) {
        creatorAddressSpan.textContent = data.creatorAddress;
        totalMembersSpan.textContent = data.totalMembers;
      }
    } catch (error) {
      console.error("Error fetching club info:", error);
    }
  }

  async function fetchOpenLoans() {
    loansListDiv.innerHTML = `<div class="spinner"></div>`;
    try {
      const response = await fetch("/api/open-loans");
      const result = await response.json();
      if (result.success && result.data.length > 0) {
        loansListDiv.innerHTML = "";
        let loansVisible = 0;
        result.data.forEach((loan) => {
          if (loan.borrower.toLowerCase() !== userAccount.toLowerCase()) {
            loansListDiv.appendChild(createLoanCard(loan));
            loansVisible++;
          }
        });
        if (loansVisible === 0)
          loansListDiv.innerHTML =
            "<p>No other members currently have open loan requests.</p>";
      } else {
        loansListDiv.innerHTML =
          "<p>There are currently no open loans to fund.</p>";
      }
    } catch (error) {
      console.error("Error fetching open loans:", error);
      loansListDiv.innerHTML = "<p>Error loading open loans.</p>";
    }
  }

  function createLoanCard(loan) {
    const card = document.createElement("div");
    card.className = "loan-card";
    const amountNeeded =
      parseFloat(loan.amountRequested) - parseFloat(loan.amountFunded);
    card.innerHTML = `
        <div class="loan-card-info">Loan ID<p><strong>#${
          loan.loanId
        }</strong></p></div>
        <div class="loan-card-info">Needed<p><strong>${amountNeeded.toFixed(
          4
        )} RON</strong></p></div>
        <div class="loan-card-funding">
            <div class="form-group">
                <input type="text" placeholder="Amount to fund" class="fund-amount-input">
                <button class="fund-loan-btn" data-loan-id="${
                  loan.loanId
                }">Fund Loan</button>
            </div>
            <p class="status-message"></p>
        </div>`;
    card
      .querySelector(".fund-loan-btn")
      .addEventListener("click", handleFundLoan);
    return card;
  }

  async function fetchMyLoans(address) {
    myLoansListDiv.innerHTML = `<div class="spinner"></div>`;
    try {
      const response = await fetch(`/api/my-loans/${address}`);
      const result = await response.json();
      if (result.success && result.data.length > 0) {
        myLoansListDiv.innerHTML = "";
        result.data.forEach((loan) =>
          myLoansListDiv.appendChild(createMyLoanCard(loan))
        );
      } else {
        myLoansListDiv.innerHTML = "<p>You have not borrowed any loans.</p>";
      }
    } catch (error) {
      console.error("Error fetching my loans:", error);
      myLoansListDiv.innerHTML = "<p>Could not load your loans.</p>";
    }
  }

  function createMyLoanCard(loan) {
    const card = document.createElement("div");
    card.className = "loan-card";
    card.dataset.loanId = loan.loanId;
    let statusHTML = `<span class="loan-status status-pending">Not Active</span>`;
    if (loan.isDefaulted)
      statusHTML = `<span class="loan-status status-defaulted">Defaulted</span>`;
    else if (loan.isPaidOff)
      statusHTML = `<span class="loan-status status-paid">Paid Off</span>`;
    else if (loan.isActive)
      statusHTML = `<span class="loan-status status-active">Active</span>`;
    const dueDate = new Date(loan.nextPaymentDue * 1000).toLocaleDateString();

    card.innerHTML = `
        <div class="loan-card-info">Loan ID<p><strong>#${
          loan.loanId
        }</strong></p></div>
        <div class="loan-card-info">Principal<p><strong>${
          loan.amountRequested
        } RON</strong></p></div>
        <div class="loan-card-info">Status<p>${statusHTML}</p></div>
        <div class="loan-card-actions">
            ${
              loan.isActive && !loan.isPaidOff
                ? `<button class="repay-loan-btn" data-loan-id="${loan.loanId}" data-amount="${loan.nextPaymentAmount}">Pay ${loan.nextPaymentAmount} RON</button><small>Due: ${dueDate}</small>`
                : `<button class="repay-loan-btn" disabled>No Payment Due</button>`
            }
            <p class="status-message"></p>
        </div>`;

    card.addEventListener("click", (e) => {
      if (e.target.classList.contains("repay-loan-btn")) return;
      openLoanModal(loan.loanId);
    });

    if (loan.isActive && !loan.isPaidOff) {
      card
        .querySelector(".repay-loan-btn")
        .addEventListener("click", handleRepayment);
    }
    return card;
  }

  function openLoanModal(loanId) {
    loanModal.classList.remove("hidden");
    modalBody.innerHTML = `<div class="spinner"></div>`;
    fetchLoanDetails(loanId);
  }

  function closeLoanModal() {
    loanModal.classList.add("hidden");
  }

  async function fetchLoanDetails(loanId) {
    try {
      const response = await fetch(`/api/loan-details/${loanId}`);
      const result = await response.json();
      if (result.success) {
        modalBody.innerHTML = createLoanDetailsHTML(result.data);
      } else {
        modalBody.innerHTML = `<p>Error loading loan details.</p>`;
      }
    } catch (error) {
      console.error("Error fetching loan details:", error);
      modalBody.innerHTML = `<p>Error connecting to the server.</p>`;
    }
  }

  function createLoanDetailsHTML(data) {
    let installmentsHTML = data.installments
      .map(
        (inst) =>
          `<tr>
            <td>${inst.index + 1}</td><td>${inst.dueDateFormatted}</td><td>${
            inst.amountDue
          } RON</td>
            <td>${inst.lateFeesAccrued} RON</td><td class="paid-${
            inst.isPaid
          }">${inst.isPaid ? "Yes" : "No"}</td>
        </tr>`
      )
      .join("");

    let lendersHTML =
      data.lenders.length > 0
        ? data.lenders
            .map(
              (lender) =>
                `<li><span class="lender-address">${lender.address}</span> <strong>${lender.amount} RON</strong></li>`
            )
            .join("")
        : "<li>No funders for this loan yet.</li>";

    let defaultCheckHTML =
      !data.isDefaulted && !data.isPaidOff
        ? `<div class="action-card" style="margin-top: 20px;">
            <h4>Maintenance</h4><p class="small-text">If you believe this loan is in default (3+ missed payments), any member can trigger a check.</p>
            <button class="repay-loan-btn" id="defaultCheckBtn" data-loan-id="${data.loanId}">Check for Default</button>
            <p class="status-message" id="defaultCheckStatus"></p>
           </div>`
        : "";

    return `
        <h3>Details for Loan #${data.loanId}</h3><p><strong>Borrower:</strong> ${data.borrower}</p>
        <p><strong>Amount Requested:</strong> ${data.amountRequested} RON</p>
        <table class="installments-table"><thead><tr><th>#</th><th>Due Date</th><th>Amount Due</th><th>Late Fees</th><th>Paid</th></tr></thead><tbody>${installmentsHTML}</tbody></table>
        <div class="lenders-list"><h4>Funders</h4><ul>${lendersHTML}</ul></div>
        ${defaultCheckHTML}`;
  }

  async function executeTransaction(
    txFunction,
    statusP,
    button,
    successMessage
  ) {
    statusP.innerHTML = `<div class="spinner"></div>`;
    if (button) {
      if (button instanceof NodeList)
        button.forEach((b) => (b.disabled = true));
      else button.disabled = true;
    }
    try {
      const tx = await txFunction();
      statusP.textContent = `Transaction sent! Waiting for confirmation...`;
      const receipt = await tx.wait();
      statusP.innerHTML = `${successMessage} <a href="https://saigon-app.roninchain.com/tx/${receipt.transactionHash}" target="_blank">View on Explorer</a>`;
      return { success: true, receipt: receipt };
    } catch (error) {
      console.error("Transaction failed:", error);
      statusP.textContent = `Error: ${
        error.reason || "An unknown error occurred."
      }`;
      return { success: false, error: error };
    } finally {
      if (button) {
        setTimeout(() => {
          if (button instanceof NodeList)
            button.forEach((b) => (b.disabled = false));
          else button.disabled = false;
          if (statusP.textContent.startsWith("Error:"))
            statusP.textContent = "";
        }, 5000);
      }
    }
  }

  async function handleApply() {
    const idString = idStringInput.value.trim();
    if (!idString) return alert("Please provide an identifier.");
    await executeTransaction(
      () => contract.applyToJoin(idString),
      applyStatusP,
      applyBtn,
      "Application submitted!"
    );
  }

  async function handleActivate() {
    const success = await executeTransaction(
      () =>
        contract.activateMembership({ value: ethers.utils.parseEther("0.1") }),
      activateStatusP,
      activateBtn,
      "Activation successful! Refreshing..."
    );
    if (success) setTimeout(() => window.location.reload(), 2000);
  }

  async function handleCheckApplicant() {
    const address = applicantAddressInput.value.trim();
    if (!ethers.utils.isAddress(address))
      return alert("Please enter a valid wallet address.");

    voteCardDiv.classList.remove("hidden");
    voteCardDiv.innerHTML = `<div class="spinner"></div>`;

    try {
      const response = await fetch(
        `/api/applicant-status/${address}/${userAccount}`
      );
      const result = await response.json();

      if (result.success) {
        const data = result.data;

        let statusText = "";
        if (data.decisionMade) {
          statusText = data.isApproved
            ? "<strong>Status: Approved</strong>"
            : "<strong>Status: Rejected</strong>";
        } else {
          statusText = "<strong>Status: Voting in progress...</strong>";
        }

        let voteDisplayText = `<p>Votes: ${data.positiveVotes} For, ${data.negativeVotes} Against. (${data.requiredVotes} total votes needed for a decision)</p>`;

        let voteButtonsHTML = "";
        if (!data.memberHasVoted && !data.decisionMade) {
          voteButtonsHTML = `
                    <div class="vote-buttons">
                        <button class="vote-approve" data-address="${address}" data-vote="true">Vote Approve</button>
                        <button class="vote-reject" data-address="${address}" data-vote="false">Vote Reject</button>
                    </div>
                `;
        } else if (data.memberHasVoted) {
          voteButtonsHTML = `<p class="status-message"><strong>You have already voted on this applicant.</strong></p>`;
        }

        voteCardDiv.innerHTML = `
                <p><strong>Applicant:</strong> ${address.substring(
                  0,
                  10
                )}...</p>
                <p>${statusText}</p>
                ${voteDisplayText}
                ${voteButtonsHTML}
                <p class="status-message" id="voteStatus"></p>
            `;

        if (!data.memberHasVoted && !data.decisionMade) {
          voteCardDiv
            .querySelector(".vote-approve")
            .addEventListener("click", handleVote);
          voteCardDiv
            .querySelector(".vote-reject")
            .addEventListener("click", handleVote);
        }
      } else {
        voteCardDiv.innerHTML = `<p>Could not fetch status for this applicant. Error: ${result.error}</p>`;
      }
    } catch (error) {
      console.error("Failed to check applicant status:", error);
      voteCardDiv.innerHTML = `<p>Error connecting to the server to check applicant status.</p>`;
    }
  }

  async function handleVote(event) {
    const button = event.target,
      applicant = button.dataset.address,
      vote = button.dataset.vote === "true",
      voteStatusP = document.getElementById("voteStatus");
    const success = await executeTransaction(
      () => contract.voteOnApplicant(applicant, vote),
      voteStatusP,
      button.parentElement.querySelectorAll("button"),
      "Vote cast successfully!"
    );
    if (success) setTimeout(() => handleCheckApplicant(), 2000);
  }

  async function handleDeposit() {
    const amount = depositAmountInput.value.trim();
    if (!amount || isNaN(amount) || parseFloat(amount) <= 0)
      return alert("Please enter a valid amount.");
    const success = await executeTransaction(
      () => contract.deposit({ value: ethers.utils.parseEther(amount) }),
      depositStatusP,
      depositBtn,
      "Deposit successful!"
    );
    if (success) {
      await fetchMemberInfo(userAccount);
      setTimeout(() => {
        depositStatusP.textContent = "";
        depositAmountInput.value = "";
      }, 4000);
    }
  }

  async function handleWithdraw() {
    const amount = withdrawAmountInput.value.trim();
    if (!amount || isNaN(amount) || parseFloat(amount) <= 0)
      return alert("Please enter a valid amount.");
    const success = await executeTransaction(
      () => contract.withdraw(ethers.utils.parseEther(amount)),
      withdrawStatusP,
      withdrawBtn,
      "Withdrawal successful!"
    );
    if (success) {
      await fetchMemberInfo(userAccount);
      setTimeout(() => {
        withdrawStatusP.textContent = "";
        withdrawAmountInput.value = "";
      }, 4000);
    }
  }

  async function handleLoanRequest() {
    const amount = loanAmountInput.value.trim();
    if (!amount || isNaN(amount) || parseFloat(amount) <= 0)
      return alert("Please enter a valid amount.");
    const success = await executeTransaction(
      () => contract.requestLoan(ethers.utils.parseEther(amount)),
      loanRequestStatusP,
      requestLoanBtn,
      "Loan requested successfully!"
    );
    if (success) {
      await fetchMemberInfo(userAccount);
      await fetchOpenLoans();
      setTimeout(() => {
        loanRequestStatusP.textContent = "";
        loanAmountInput.value = "";
      }, 4000);
    }
  }

  async function handleFundLoan(event) {
    const button = event.target,
      card = button.closest(".loan-card"),
      statusP = card.querySelector(".status-message"),
      amountInput = card.querySelector(".fund-amount-input"),
      loanId = button.dataset.loanId,
      amount = amountInput.value.trim();
    if (!amount || isNaN(amount) || parseFloat(amount) <= 0)
      return alert("Please enter a valid amount.");

    const availableSavings = parseFloat(availableSavingsSpan.textContent);
    const amountToFund = parseFloat(amount);

    if (amountToFund > availableSavings) {
      alert(
        `Error: Insufficient savings.\n\nYou are trying to fund ${amountToFund} RON, but you only have ${availableSavings} RON available in your Stokvel savings.\n\nPlease make a deposit first.`
      );
      return;
    }
    amountInput.disabled = true;
    const { success } = await executeTransaction(
      () => contract.fundLoan(loanId, ethers.utils.parseEther(amount)),
      statusP,
      button,
      "Loan funded successfully!"
    );
    if (success) {
      await fetchMemberInfo(userAccount);
      await fetchOpenLoans();
    } else {
      amountInput.disabled = false;
    }
  }

  async function handleRepayment(event) {
    const button = event.target,
      statusP = button.parentElement.querySelector(".status-message"),
      loanId = button.dataset.loanId,
      amount = button.dataset.amount;
    const success = await executeTransaction(
      () =>
        contract.makeMonthlyPayment(loanId, {
          value: ethers.utils.parseEther(amount),
        }),
      statusP,
      button,
      "Payment successful!"
    );
    if (success) await fetchMemberInfo(userAccount);
  }

  async function handleDefaultCheck(event) {
    const button = event.target;
    const loanId = button.dataset.loanId;
    const statusP = document.getElementById("defaultCheckStatus");

    const result = await executeTransaction(
      () => contract.checkLoanDefault(loanId),
      statusP,
      button,
      "Default check successful! The loan has been marked as defaulted."
    );

    if (result.success) {
      openLoanModal(loanId);
      fetchMemberInfo(userAccount);
    } else {
      if (result.error && result.error.data === "0xf9ca3207") {
        statusP.textContent =
          "Status: This loan is not yet in a default state. (This is expected for healthy loans)";
      } else {
        statusP.textContent +=
          " (This is expected if the loan is not 3+ payments overdue.)";
      }
    }
  }

  async function handleCloseAccount() {
    const lentOut = parseFloat(amountLentOutSpan.textContent);
    const lockedCollateral = parseFloat(amountLockedCollateralSpan.textContent);

    if (lentOut > 0 || lockedCollateral > 0) {
      alert(
        `You cannot close your account because you have outstanding funds.\n\n- Amount Lent Out: ${lentOut} RON\n- Locked as Collateral: ${lockedCollateral} RON\n\nPlease wait for loans to be repaid or resolve defaulted loans to proceed.`
      );
      return;
    }

    if (
      !confirm(
        "Are you sure you want to close your account? This action is irreversible."
      )
    )
      return;
    const success = await executeTransaction(
      () => contract.closeAccount(),
      closeAccountStatusP,
      closeAccountBtn,
      "Account closed successfully. Logging out..."
    );
    if (success) setTimeout(() => window.location.reload(), 3000);
  }

  async function fetchAutoFundSettings(address) {
    try {
      const response = await fetch(`/api/agent/autofund?address=${address}`);
      const result = await response.json();

      if (result.success) {
        maxFundAmountInput.value = result.data.max_fund_amount;
        minSavingsBalanceInput.value = result.data.min_savings_balance;
        autoFundToggle.checked = result.data.is_active;
        console.log("Existing Auto-Fund settings loaded.");
      } else {
        maxFundAmountInput.value = "";
        minSavingsBalanceInput.value = "";
        autoFundToggle.checked = false;
        console.log("No Auto-Fund rule found for this user yet.");
      }
    } catch (error) {
      console.error("Error fetching agent settings:", error);
    }
  }

  async function handleSaveAutoFund() {
    autoFundStatusP.innerHTML = `<div class="spinner"></div>`;
    saveAutoFundBtn.disabled = true;
    const settings = {
      address: userAccount,
      max_fund_amount: maxFundAmountInput.value,
      min_savings_balance: minSavingsBalanceInput.value,
      is_active: autoFundToggle.checked,
    };
    try {
      const response = await fetch("/api/agent/autofund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const result = await response.json();
      autoFundStatusP.textContent = result.success
        ? "Agent settings saved!"
        : `Error: ${result.error}`;
    } catch (error) {
      console.error("Error saving agent settings:", error);
      autoFundStatusP.textContent = "Error connecting to server.";
    } finally {
      setTimeout(() => {
        saveAutoFundBtn.disabled = false;
        autoFundStatusP.textContent = "";
      }, 4000);
    }
  }

  async function handleGetInsight() {
    geminiInsightCard.classList.remove("hidden");
    geminiInsightCard.innerHTML = `<div class="spinner"></div>`;
    getInsightBtn.disabled = true;
    try {
      const userData = {
        totalSavings: totalSavingsSpan.textContent,
        availableSavings: availableSavingsSpan.textContent,
        amountLentOut: amountLentOutSpan.textContent,
        amountLockedCollateral: amountLockedCollateralSpan.textContent,
        borrowedLoanCount: myLoansListDiv.querySelectorAll(".loan-card").length,
        openLoanCount: loansListDiv.querySelectorAll(".loan-card").length,
      };
      const response = await fetch("/api/gemini-insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userData),
      });
      const result = await response.json();
      if (result.success) {
        const converter = new showdown.Converter();
        geminiInsightCard.innerHTML = converter.makeHtml(result.insight);
      } else {
        geminiInsightCard.innerHTML = `<p>Error: ${result.error}</p>`;
      }
    } catch (error) {
      console.error("Error fetching AI insight:", error);
      geminiInsightCard.innerHTML = `<p>Could not connect to the AI assistant.</p>`;
    } finally {
      getInsightBtn.disabled = false;
    }
  }

  connectWalletBtn.addEventListener("click", connectWallet);
  applyBtn.addEventListener("click", handleApply);
  activateBtn.addEventListener("click", handleActivate);
  checkApplicantBtn.addEventListener("click", handleCheckApplicant);
  depositBtn.addEventListener("click", handleDeposit);
  withdrawBtn.addEventListener("click", handleWithdraw);
  requestLoanBtn.addEventListener("click", handleLoanRequest);
  modalCloseBtn.addEventListener("click", closeLoanModal);
  loanModal.addEventListener("click", (e) => {
    if (e.target === loanModal) closeLoanModal();
  });
  modalBody.addEventListener("click", function (e) {
    if (e.target && e.target.id === "defaultCheckBtn") handleDefaultCheck(e);
  });
  getInsightBtn.addEventListener("click", handleGetInsight);
  saveAutoFundBtn.addEventListener("click", handleSaveAutoFund);
  closeAccountBtn.addEventListener("click", handleCloseAccount);

  init();
});

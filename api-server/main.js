const port          = 8080;
const express       = require('express');
const session       = require('express-session');
const bodyParser    = require('body-parser');
const app           = express();
const cors          = require('cors');
const crypto        = require('crypto');
const fs            = require('fs');

const secret        = 'abcdefg';
//import resData from './res-data.js';
//const resData = require('./res-data.js');
const sessions = {};
const _accounts = require('./api/accounts.json');
const accounts = {};

_accounts.forEach(function(account){
    accounts[account.login] = account;
});

app.use(express.static('public'));
//app.use(bodyParser.urlencoded({ extended: true }));
app.use(session({ secret: 'keyboard cat', cookie: { maxAge: 3600000 }}));
app.use(cors());
//app.use(express.urlencoded({ extended: true }));

app.post('/api', (req, res) => {
    let response = {auth: false};
    // let toHashStr = JSON.stringify(req.body);
    // let resHash = crypto.createHash('sha1').update(toHashStr).digest('hex');
    // console.log('resHash: ',resHash);
    console.log('Body:', req.body);
    let request = JSON.parse(req.body.request);
    console.log('request JSON:', request);
    console.log('sessions: ',sessions);

    if(request.mode === 'get' && request.data != undefined){
        if(request.token !== undefined && sessions[request.token] !== undefined){
            response.auth = true;
            request.data.forEach(function(obj){
                if(obj.action != undefined){
                    response = Object.assign(response, require('./api/'+obj.action+'.json'));
                    if((obj.action === 'login' || obj.action === 'user')){
                        response[obj.action] = Object.assign(response[obj.action], {role_id:accounts[sessions[request.token]].role_id});
                        response[obj.action] = Object.assign(response[obj.action], {login: sessions[request.token]});
                    }
                }
            });
        }
    }

    if(request.mode === 'auth' && accounts[request.login] !== undefined){
        if(request.password === accounts[request.login].password){
            console.log('auth true: ',request);
            //let timestamp = new Date();
            let resHash = crypto.createHash('sha1').update(Date.now()+'').digest('hex');
            sessions[resHash] = request.login;
            response.auth = true;
            response = Object.assign(response, {'token':resHash});
        }
        else{
            console.log('auth false: ',request);
        }
    }
    console.log('response: ',response);
    res.send(response);
});

app.listen(port, function () {
  console.log('Example app listening on port '+port+'!');
});
